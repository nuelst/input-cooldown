import { createApp, createSSRApp, defineComponent, effectScope, h, nextTick, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'

import { createMemoryStorage, type ServerCooldownState, type StorageAdapter } from '../src/core'
import { triggerAttributes, useCooldown, useCooldownProgress } from '../src/vue'

function Resend(storage: StorageAdapter, extra: { serverState?: ServerCooldownState; onResend?: () => void } = {}) {
  return defineComponent({
    setup() {
      const cd = useCooldown({ storageKey: 'otp', storage, duration: 5, ...extra })
      return () =>
        h('button', { ...triggerAttributes(cd), onClick: cd.trigger }, [
          cd.status === 'counting' ? `Resend in ${cd.remaining}` : 'Resend code',
        ])
    },
  })
}

function mount(component: ReturnType<typeof defineComponent>, container = document.createElement('div')) {
  document.body.appendChild(container)
  const app = createApp(component)
  app.mount(container)
  return { container, unmount: () => (app.unmount(), container.remove()) }
}

describe('vue: useCooldown', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(1_000_000)
  })
  afterEach(() => vi.useRealTimers())

  it('renders, triggers and counts down', async () => {
    const onResend = vi.fn()
    const { container, unmount } = mount(Resend(createMemoryStorage(), { onResend }))
    const button = container.querySelector('button')!
    await nextTick() // the real state renders right after mount
    expect(button.getAttribute('data-state')).toBe('idle')
    expect(button.textContent).toBe('Resend code')

    button.click()
    await vi.waitFor(() => expect(button.getAttribute('data-state')).toBe('counting'))
    expect(onResend).toHaveBeenCalledTimes(1)
    expect(button.getAttribute('aria-disabled')).toBe('true')
    expect(button.textContent).toBe('Resend in 5')

    vi.advanceTimersByTime(2_000)
    await nextTick()
    expect(button.textContent).toBe('Resend in 3')
    vi.advanceTimersByTime(3_000)
    await nextTick()
    expect(button.getAttribute('data-state')).toBe('ready')
    unmount()
  })

  it('a ref storageKey switches state', async () => {
    const storage = createMemoryStorage()
    storage.set('b', { startedAt: 1_000_000, endsAt: 1_009_000, attempt: 1 })
    const key = ref('a')
    const { container, unmount } = mount(
      defineComponent({
        setup() {
          const cd = useCooldown({ storageKey: key, storage })
          return () => h('i', `${cd.status}:${cd.remaining}`)
        },
      }),
    )
    await nextTick()
    expect(container.textContent).toBe('idle:0')
    key.value = 'b'
    await nextTick()
    expect(container.textContent).toBe('counting:9')
    unmount()
  })

  it('stops listening when unmounted', () => {
    const inner = createMemoryStorage()
    let active = 0
    const storage: StorageAdapter = {
      ...inner,
      subscribe(key, cb) {
        active++
        const off = inner.subscribe!(key, cb)
        return () => {
          active--
          off()
        }
      },
    }
    const { unmount } = mount(Resend(storage))
    expect(active).toBe(1)
    unmount()
    expect(active).toBe(0)
  })

  it('works in an effectScope outside components', () => {
    const scope = effectScope()
    const cd = scope.run(() => useCooldown({ storageKey: 's', storage: createMemoryStorage(), duration: 3 }))!
    expect(cd.status).toBe('idle')
    cd.start()
    expect(cd.remaining).toBe(3)
    scope.stop()
  })

  it('SSR: hydrating by default, the real state with serverState', async () => {
    const storage = createMemoryStorage()
    expect(await renderToString(createSSRApp(Resend(storage)))).toContain('data-state="hydrating"')

    const serverState = { cooldown: { startedAt: 1_000_000, endsAt: 1_020_000, attempt: 1 }, now: 1_000_000 }
    const html = await renderToString(createSSRApp(Resend(storage, { serverState })))
    expect(html).toContain('data-remaining="20"')
    expect(html).toContain('Resend in 20')
  })

  it('hydrates without mismatch, then shows the live state', async () => {
    const cooldown = { startedAt: 1_000_000, endsAt: 1_020_000, attempt: 1 }
    const serverState = { cooldown, now: 1_000_000 }
    const storage = createMemoryStorage()
    storage.set('otp', cooldown)
    const html = await renderToString(createSSRApp(Resend(storage, { serverState })))

    vi.setSystemTime(1_002_000)
    const container = document.createElement('div')
    container.innerHTML = html
    document.body.appendChild(container)
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    createSSRApp(Resend(storage, { serverState })).mount(container)
    expect(warn).not.toHaveBeenCalled()
    expect(error).not.toHaveBeenCalled()
    await nextTick()
    expect(container.querySelector('button')!.getAttribute('data-remaining')).toBe('18')
    container.remove()
  })
})

describe('vue: useCooldownProgress', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(1_000_000)
  })
  afterEach(() => vi.useRealTimers())

  it('follows the clock, then stays at 1', async () => {
    const { container, unmount } = mount(
      defineComponent({
        setup() {
          const cd = useCooldown({ storageKey: 'p', storage: createMemoryStorage(), duration: 10, autoStart: true })
          const progress = useCooldownProgress(cd)
          return () => h('i', progress.value.toFixed(2))
        },
      }),
    )
    await nextTick()
    expect(container.textContent).toBe('0.00')
    vi.advanceTimersByTime(5_000)
    await nextTick()
    expect(container.textContent).toBe('0.50')
    vi.advanceTimersByTime(6_000)
    await nextTick()
    expect(container.textContent).toBe('1.00')
    unmount()
  })
})
