import { createCooldownStore, createMemoryStorage } from '../src/core'
import { bindTrigger, defineCooldownElement, type CooldownButtonElement } from '../src/element'

const flush = () => Promise.resolve()

describe('bindTrigger', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(1_000_000)
    document.body.innerHTML = ''
  })
  afterEach(() => vi.useRealTimers())

  it('clicks trigger, attributes and text follow the snapshot', async () => {
    document.body.innerHTML = `
      <button id="b">
        <span data-cooldown-show="idle ready">Resend code</span>
        <span data-cooldown-show="counting">Resend in <span data-cooldown-value></span></span>
      </button>`
    const button = document.getElementById('b')!
    const onResend = vi.fn()
    const store = createCooldownStore({ storageKey: 'otp', storage: createMemoryStorage(), duration: 5, onResend })
    const unbind = bindTrigger(button, store, { announce: true })

    const [idle, counting] = button.querySelectorAll<HTMLElement>('[data-cooldown-show]')
    expect(button.getAttribute('type')).toBe('button')
    expect(button.getAttribute('data-state')).toBe('idle')
    expect(button.hasAttribute('aria-disabled')).toBe(false)
    expect(idle!.hidden).toBe(false)
    expect(counting!.hidden).toBe(true)

    button.click()
    await vi.waitFor(() => expect(button.getAttribute('data-state')).toBe('counting'))
    expect(onResend).toHaveBeenCalledTimes(1)
    expect(button.getAttribute('aria-disabled')).toBe('true')
    expect(button.getAttribute('data-remaining')).toBe('5')
    expect(button.querySelector('[data-cooldown-value]')!.textContent).toBe('0:05')
    expect(counting!.hidden).toBe(false)
    const region = button.nextElementSibling!
    expect(region.getAttribute('role')).toBe('status')
    expect(region.textContent).toContain('5 seconds')

    button.click() // blocked
    await flush()
    expect(onResend).toHaveBeenCalledTimes(1)

    vi.advanceTimersByTime(2_000)
    expect(button.querySelector('[data-cooldown-value]')!.textContent).toBe('0:03')
    vi.advanceTimersByTime(3_000)
    expect(button.getAttribute('data-state')).toBe('ready')
    expect(region.textContent).toContain('new code now')

    unbind()
    expect(button.nextElementSibling).toBeNull()
    button.click()
    await flush()
    expect(onResend).toHaveBeenCalledTimes(1)
  })

  it('a click handler can cancel with preventDefault', async () => {
    const button = document.createElement('button')
    const onResend = vi.fn()
    button.addEventListener('click', e => e.preventDefault())
    bindTrigger(button, createCooldownStore({ storageKey: 'x', storage: createMemoryStorage(), onResend }))
    button.click()
    await flush()
    expect(onResend).not.toHaveBeenCalled()
  })
})

describe('<cooldown-button>', () => {
  beforeAll(() => {
    defineCooldownElement()
  })
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(1_000_000)
    document.body.innerHTML = ''
  })
  afterEach(() => vi.useRealTimers())

  function mount(attrs: string, storage = createMemoryStorage()) {
    const host = document.createElement('div')
    host.innerHTML = `<cooldown-button ${attrs}><button>Resend <span data-cooldown-value></span></button></cooldown-button>`
    const el = host.firstElementChild as CooldownButtonElement
    el.storage = storage
    document.body.appendChild(host)
    return { el, button: el.querySelector('button')! }
  }

  it('is defined once; defining again returns the same class', () => {
    expect(customElements.get('cooldown-button')).toBeDefined()
    expect(defineCooldownElement()).toBe(customElements.get('cooldown-button'))
  })

  it('reads attributes, runs a backoff and fires events', async () => {
    const { el, button } = mount('storage-key="otp" duration="5,10" max-attempts="2"')
    const onResend = vi.fn()
    el.onResend = onResend
    const changes: string[] = []
    const ready = vi.fn()
    el.addEventListener('cooldown-change', e => changes.push((e as CustomEvent).detail.status))
    el.addEventListener('cooldown-ready', ready)

    expect(el.getAttribute('data-state')).toBe('idle')
    button.click()
    await vi.waitFor(() => expect(el.getAttribute('data-remaining')).toBe('5'))
    expect(onResend).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(5_000)
    expect(ready).toHaveBeenCalledTimes(1)

    button.click()
    await vi.waitFor(() => expect(el.getAttribute('data-remaining')).toBe('10'))
    vi.advanceTimersByTime(10_000)
    expect(el.getAttribute('data-state')).toBe('exhausted')
    expect(changes).toContain('loading')
    expect(changes.at(-1)).toBe('exhausted')
  })

  it('keeps onResend set before the element was defined', async () => {
    const host = document.createElement('div')
    host.innerHTML = '<early-button storage-key="e"><button></button></early-button>'
    const el = host.firstElementChild as CooldownButtonElement
    const onResend = vi.fn()
    el.onResend = onResend
    el.storage = createMemoryStorage()
    document.body.appendChild(host)
    defineCooldownElement('early-button')
    el.querySelector('button')!.click()
    await vi.waitFor(() => expect(onResend).toHaveBeenCalledTimes(1))
  })

  it('exposes the store, e.g. for a server Retry-After', () => {
    const { el } = mount('storage-key="otp"')
    el.store!.start({ retryAfter: 90 })
    expect(el.getAttribute('data-remaining')).toBe('90')
  })

  it('two elements with the same key stay in sync; removal unsubscribes', () => {
    const storage = createMemoryStorage()
    const a = mount('storage-key="same" duration="8"', storage)
    const b = mount('storage-key="same" duration="8"', storage)
    a.el.store!.start()
    expect(b.el.getAttribute('data-remaining')).toBe('8')

    b.el.remove()
    vi.advanceTimersByTime(3_000)
    expect(a.el.getAttribute('data-remaining')).toBe('5')
    expect(b.el.getAttribute('data-remaining')).toBe('8') // detached, no longer updated
  })

  it('auto-start and attribute changes', () => {
    const { el } = mount('storage-key="auto" duration="4" auto-start')
    expect(el.getAttribute('data-remaining')).toBe('4')
    el.setAttribute('storage-key', 'other')
    expect(el.getAttribute('data-remaining')).toBe('4') // new key, auto-start again
    expect(el.store).toBeDefined()
  })
})
