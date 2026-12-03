import { act, fireEvent, render, screen } from '@testing-library/react'
import * as React from 'react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'

import { Cooldown, createMemoryStorage, useCooldown, useCooldownProgress } from '../src'

describe('React adapter', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(1_000_000)
  })
  afterEach(() => vi.useRealTimers())

  function Example(props: { onResend?: () => void; storage?: ReturnType<typeof createMemoryStorage> }) {
    return (
      <Cooldown.Root
        storageKey="otp"
        storage={props.storage ?? createMemoryStorage()}
        duration={5}
        onResend={props.onResend}
      >
        <Cooldown.Trigger>
          {cd => (cd.status === 'counting' ? <>Resend in <Cooldown.Value /></> : 'Resend code')}
        </Cooldown.Trigger>
        <Cooldown.Announcer />
      </Cooldown.Root>
    )
  }

  it('renders, counts down and announces only on status changes', async () => {
    const onResend = vi.fn()
    render(<Example onResend={onResend} />)
    const button = screen.getByRole('button')
    expect(button.textContent).toContain('Resend code')
    expect(button.getAttribute('data-state')).toBe('idle')

    await act(async () => {
      fireEvent.click(button)
    })
    expect(onResend).toHaveBeenCalledTimes(1)
    expect(button.textContent).toContain('Resend in 0:05')
    expect(button.getAttribute('aria-disabled')).toBe('true')
    expect(screen.getByRole('status').textContent).toContain('5 seconds')

    act(() => vi.advanceTimersByTime(2000))
    expect(button.textContent).toContain('Resend in 0:03')
    expect(screen.getByRole('status').textContent).toContain('5 seconds') // not re-announced

    await act(async () => {
      fireEvent.click(button) // blocked
    })
    expect(onResend).toHaveBeenCalledTimes(1)

    act(() => vi.advanceTimersByTime(3000))
    expect(button.textContent).toContain('Resend code')
    expect(button.getAttribute('data-state')).toBe('ready')
    expect(screen.getByRole('status').textContent).toContain('new code now')
  })

  it('SSR renders the hydrating state', () => {
    function Server() {
      const cd = useCooldown({ storageKey: 'ssr', storage: createMemoryStorage() })
      return <span>{cd.status}</span>
    }
    expect(renderToString(<Server />)).toContain('hydrating')
  })

  it('SSR markup: hydrating, blocked and silent, then hydrates without mismatch', async () => {
    const storage = createMemoryStorage()
    // Already counting in the browser (e.g. after a reload)
    storage.set('otp', { startedAt: 1_000_000, endsAt: 1_000_000 + 5_000, attempt: 1 })

    const html = renderToString(<Example storage={storage} />)
    const container = document.createElement('div')
    container.innerHTML = html
    const button = container.querySelector('button')!
    expect(button.getAttribute('data-state')).toBe('hydrating')
    expect(button.getAttribute('aria-disabled')).toBe('true')
    expect(button.hasAttribute('data-remaining')).toBe(false)
    const status = container.querySelector('[role="status"]')!
    expect(status.getAttribute('aria-live')).toBe('polite')
    expect(status.textContent).toBe('')

    const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
    document.body.appendChild(container)
    const recoverable = vi.fn()
    let root!: ReturnType<typeof hydrateRoot>
    await act(async () => {
      root = hydrateRoot(container, <Example storage={storage} />, {
        onRecoverableError: recoverable,
      })
    })
    expect(recoverable).not.toHaveBeenCalled()
    expect(errors).not.toHaveBeenCalled()
    // After hydration the real state shows up
    expect(button.getAttribute('data-state')).toBe('counting')
    expect(button.getAttribute('data-remaining')).toBe('5')
    act(() => root.unmount())
    container.remove()
  })

  it('two useCooldown with autoStart and the same key run one countdown', () => {
    const storage = createMemoryStorage()
    function Twice() {
      const a = useCooldown({ storageKey: 'auto', storage, duration: 9, autoStart: true })
      const b = useCooldown({ storageKey: 'auto', storage, duration: 9, autoStart: true })
      return (
        <>
          <span data-testid="a">{`${a.status}:${a.remaining}:${a.attempt}:${a.endsAt}`}</span>
          <span data-testid="b">{`${b.status}:${b.remaining}:${b.attempt}:${b.endsAt}`}</span>
        </>
      )
    }
    render(
      <React.StrictMode>
        <Twice />
      </React.StrictMode>,
    )
    const a = screen.getByTestId('a').textContent
    expect(a).toBe(`counting:9:1:${1_000_000 + 9_000}`)
    expect(screen.getByTestId('b').textContent).toBe(a)

    act(() => vi.advanceTimersByTime(9_000))
    expect(screen.getByTestId('a').textContent).toMatch(/^ready:0:1:/)
    expect(screen.getByTestId('b').textContent).toMatch(/^ready:0:1:/)
  })

  it('useCooldownProgress follows the clock between ticks, then stays at 1', () => {
    const storage = createMemoryStorage()
    function Bar() {
      const cd = useCooldown({ storageKey: 'bar', storage, duration: 10, autoStart: true })
      const p = useCooldownProgress(cd)
      return <span data-testid="p">{p.toFixed(2)}</span>
    }
    render(<Bar />)
    const p = () => screen.getByTestId('p').textContent
    expect(p()).toBe('0.00')
    act(() => vi.advanceTimersByTime(2_500))
    expect(p()).toBe('0.25')
    act(() => vi.advanceTimersByTime(5_000))
    expect(p()).toBe('0.75')
    act(() => vi.advanceTimersByTime(3_000))
    expect(p()).toBe('1.00')
  })

  it('useCooldownProgress reads <Cooldown.Root> and is 1 on the server', () => {
    function Ring() {
      return <i data-p={useCooldownProgress()} />
    }
    const storage = createMemoryStorage()
    storage.set('ring', { startedAt: 1_000_000, endsAt: 1_000_000 + 4_000, attempt: 1 })
    const tree = (
      <Cooldown.Root storageKey="ring" storage={storage}>
        <Ring />
      </Cooldown.Root>
    )
    expect(renderToString(tree)).toContain('data-p="1"')
    const { container } = render(tree)
    expect(container.querySelector('i')!.getAttribute('data-p')).toBe('0')
    expect(() => render(<Ring />)).toThrow(/needs a cooldown/)
  })

  describe('Cooldown.Trigger asChild', () => {
    // A typical design-system button: forwards ref and props
    const Button = React.forwardRef<HTMLButtonElement, React.ComponentProps<'button'> & { tone?: string }>(
      ({ tone = 'primary', className, ...props }, ref) => (
        <button ref={ref} type="button" className={`btn btn-${tone} ${className ?? ''}`.trim()} {...props} />
      ),
    )

    it('renders the child with the state attributes, merged class and both refs', async () => {
      const onResend = vi.fn()
      const triggerRef = React.createRef<HTMLButtonElement>()
      const childRef = React.createRef<HTMLButtonElement>()
      render(
        <Cooldown.Root storageKey="as" storage={createMemoryStorage()} duration={5} onResend={onResend}>
          <Cooldown.Trigger asChild ref={triggerRef} className="outer">
            <Button ref={childRef} tone="ghost">
              Resend
            </Button>
          </Cooldown.Trigger>
        </Cooldown.Root>,
      )
      const button = screen.getByRole('button')
      expect(button.className).toBe('btn btn-ghost outer')
      expect(button.getAttribute('data-state')).toBe('idle')
      expect(triggerRef.current).toBe(button)
      expect(childRef.current).toBe(button)

      await act(async () => {
        fireEvent.click(button)
      })
      expect(onResend).toHaveBeenCalledTimes(1)
      expect(button.getAttribute('data-state')).toBe('counting')
      expect(button.getAttribute('aria-disabled')).toBe('true')
      expect(button.getAttribute('data-remaining')).toBe('5')
    })

    it("the child's onClick runs first and can cancel with preventDefault()", async () => {
      const onResend = vi.fn()
      const order: string[] = []
      render(
        <Cooldown.Root storageKey="as2" storage={createMemoryStorage()} onResend={onResend}>
          <Cooldown.Trigger asChild onClick={() => order.push('trigger')}>
            <a
              href="#resend"
              onClick={e => {
                order.push('child')
                e.preventDefault()
              }}
            >
              Resend
            </a>
          </Cooldown.Trigger>
        </Cooldown.Root>,
      )
      const link = screen.getByRole('link')
      expect(link.hasAttribute('type')).toBe(false)
      await act(async () => {
        fireEvent.click(link)
      })
      expect(order).toEqual(['child', 'trigger'])
      expect(onResend).not.toHaveBeenCalled()
    })

    it('works with a render function', () => {
      render(
        <Cooldown.Root storageKey="as3" storage={createMemoryStorage()}>
          <Cooldown.Trigger asChild>{cd => <Button>{cd.status}</Button>}</Cooldown.Trigger>
        </Cooldown.Root>,
      )
      expect(screen.getByRole('button').textContent).toBe('idle')
    })
  })

  it('shares an external store through the cooldown prop', () => {
    function Shared() {
      const cd = useCooldown({ storageKey: 'ext', storage: createMemoryStorage(), autoStart: true, duration: 9 })
      return (
        <Cooldown.Root cooldown={cd}>
          <Cooldown.Value data-testid="v" />
        </Cooldown.Root>
      )
    }
    render(<Shared />)
    expect(screen.getByTestId('v').textContent).toContain('0:09')
  })
})
