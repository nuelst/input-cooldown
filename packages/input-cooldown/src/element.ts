// Vanilla DOM adapter: `bindTrigger()` for any button, and the
// `<cooldown-button>` custom element built on it. No framework, no shadow
// DOM: your markup and CSS stay yours, and without JS it's a plain button.
import {
  createAnnouncer,
  createCooldownStore,
  formatRemaining,
  triggerAttributes,
  type AnnouncerMessages,
  type CooldownOptions,
  type CooldownSnapshot,
  type CooldownStore,
  type StorageAdapter,
} from './core'

export interface BindTriggerOptions {
  /**
   * Where to look for `[data-cooldown-value]` and `[data-cooldown-show]`.
   * Default: the button itself.
   */
  root?: ParentNode
  /** Text for `[data-cooldown-value]`. Default: `m:ss`. */
  format?: (seconds: number) => string
  /**
   * Adds a visually hidden live region after the button that speaks on
   * status changes. Pass messages to change what it says.
   */
  announce?: boolean | AnnouncerMessages
  /** Called with every new snapshot, after the DOM is updated. */
  onChange?: (snapshot: CooldownSnapshot) => void
}

const VISUALLY_HIDDEN =
  'position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0'

function setAttributes(el: Element, attrs: Record<string, string | number | boolean | undefined>) {
  for (const [name, value] of Object.entries(attrs)) {
    if (value === undefined) el.removeAttribute(name)
    else el.setAttribute(name, String(value))
  }
}

/**
 * Wires a button to a cooldown store: click → `trigger()`, plus the ARIA
 * and `data-*` attributes. Inside `root` it also fills
 * `[data-cooldown-value]` with the time left and shows the
 * `[data-cooldown-show="counting ready"]` elements only in those statuses.
 * Returns a function that undoes it.
 *
 *   const store = createCooldownStore({ storageKey: 'otp', onResend })
 *   bindTrigger(document.querySelector('#resend')!, store, { announce: true })
 */
export function bindTrigger(
  button: HTMLElement,
  store: CooldownStore,
  options: BindTriggerOptions = {},
): () => void {
  const root = options.root ?? button
  const format = options.format ?? formatRemaining
  if (button.tagName === 'BUTTON' && !button.hasAttribute('type')) button.setAttribute('type', 'button')

  let region: HTMLElement | null = null
  const announce = options.announce ? createAnnouncer() : null
  const messages = typeof options.announce === 'object' ? options.announce : undefined
  if (options.announce) {
    region = document.createElement('span')
    region.setAttribute('role', 'status')
    region.setAttribute('aria-live', 'polite')
    region.style.cssText = VISUALLY_HIDDEN
    button.after(region)
  }

  const render = () => {
    const s = store.getSnapshot()
    setAttributes(button, triggerAttributes(s))
    root.querySelectorAll<HTMLElement>('[data-cooldown-value]').forEach(el => {
      el.textContent = format(s.remaining)
      el.setAttribute('data-state', s.status)
    })
    root.querySelectorAll<HTMLElement>('[data-cooldown-show]').forEach(el => {
      el.hidden = !el.getAttribute('data-cooldown-show')!.split(/\s+/).includes(s.status)
    })
    if (announce && region) {
      const text = announce(s, messages)
      if (text) region.textContent = text
    }
    options.onChange?.(s)
  }

  const onClick = (e: Event) => {
    if (e.defaultPrevented || !store.getSnapshot().canResend) return
    void store.trigger()
  }

  button.addEventListener('click', onClick)
  const unsubscribe = store.subscribe(render)
  render()

  return () => {
    button.removeEventListener('click', onClick)
    unsubscribe()
    region?.remove()
  }
}

/** The `<cooldown-button>` element. */
export interface CooldownButtonElement extends HTMLElement {
  /** Called on click; same as the `onResend` option. */
  onResend: CooldownOptions['onResend']
  /** Storage adapter. Set it before the element is connected. */
  storage: StorageAdapter | undefined
  /** Text for `[data-cooldown-value]`. Default: `m:ss`. */
  format: ((seconds: number) => string) | undefined
  /** The store, once connected: `el.store.start({ retryAfter: 60 })`. */
  readonly store: CooldownStore | undefined
}

const ATTRIBUTES = ['storage-key', 'duration', 'max-attempts', 'expires-after']

function numberAttr(el: Element, name: string): number | undefined {
  const v = el.getAttribute(name)
  return v == null || v.trim() === '' ? undefined : Number(v)
}

/**
 * Registers `<cooldown-button>` (or your own tag name). Safe to call on the
 * server and more than once.
 *
 *   <cooldown-button storage-key="otp" duration="30,60,120" max-attempts="5" announce>
 *     <button>
 *       <span data-cooldown-show="idle ready error">Resend code</span>
 *       <span data-cooldown-show="counting">Resend in <span data-cooldown-value></span></span>
 *     </button>
 *   </cooldown-button>
 *
 * Attributes: `storage-key`, `duration` (seconds, or a comma list for
 * backoff), `max-attempts`, `expires-after`, `auto-start` and `announce`.
 * Events: `cooldown-change` (detail: the snapshot), `cooldown-ready` and
 * `cooldown-error` (detail: the error).
 */
export function defineCooldownElement(
  tag = 'cooldown-button',
): CustomElementConstructor | undefined {
  if (typeof customElements === 'undefined' || typeof HTMLElement === 'undefined') return undefined
  const existing = customElements.get(tag)
  if (existing) return existing

  class CooldownButton extends HTMLElement implements CooldownButtonElement {
    static observedAttributes = ATTRIBUTES

    // `declare`: no field initializers, so a value set on the element
    // before it was upgraded (`el.onResend = …`) is kept.
    declare onResend: CooldownOptions['onResend']
    declare storage: StorageAdapter | undefined
    declare format: ((seconds: number) => string) | undefined
    private _store: CooldownStore | undefined
    private _unbind: (() => void) | undefined

    get store() {
      return this._store
    }

    connectedCallback() {
      this._mount()
    }

    disconnectedCallback() {
      this._unmount()
    }

    attributeChangedCallback(name: string, prev: string | null, next: string | null) {
      if (!this._store || prev === next) return
      if (name === 'storage-key') {
        this._unmount()
        this._mount()
      } else {
        this._store.setOptions(this._options())
      }
    }

    private _options() {
      const duration = this.getAttribute('duration')
      return {
        duration: duration?.includes(',')
          ? duration.split(',').map(Number)
          : numberAttr(this, 'duration'),
        maxAttempts: numberAttr(this, 'max-attempts'),
        expiresAfter: numberAttr(this, 'expires-after'),
        onResend: () => this.onResend?.(),
        onReady: () => this.dispatchEvent(new CustomEvent('cooldown-ready')),
        onError: (error: unknown) =>
          this.dispatchEvent(new CustomEvent('cooldown-error', { detail: error })),
      }
    }

    private _mount() {
      const storageKey = this.getAttribute('storage-key')
      if (!storageKey) return
      this._store = createCooldownStore({
        storageKey,
        storage: this.storage,
        autoStart: this.hasAttribute('auto-start'),
        ...this._options(),
      })
      const button = this.querySelector<HTMLElement>('[data-cooldown-trigger]') ?? this.querySelector('button')
      if (!button) return
      const announce = this.hasAttribute('announce')
      this._unbind = bindTrigger(button, this._store, {
        root: this,
        format: s => (this.format ?? formatRemaining)(s),
        announce,
        onChange: s => {
          setAttributes(this, {
            'data-state': s.status,
            'data-remaining': s.status === 'counting' ? s.remaining : undefined,
          })
          this.dispatchEvent(new CustomEvent('cooldown-change', { detail: s }))
        },
      })
    }

    private _unmount() {
      this._unbind?.()
      this._unbind = undefined
      this._store = undefined
    }
  }

  customElements.define(tag, CooldownButton)
  return CooldownButton
}
