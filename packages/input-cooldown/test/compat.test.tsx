// Runs on every React version we support: 19 in the main test job, 17 and 18
// in the react-compat CI job. Only uses APIs that exist on all of them.
import { act, fireEvent, render, screen } from '@testing-library/react'
import * as React from 'react'
import * as ReactDOM from 'react-dom'
import { renderToString } from 'react-dom/server'

import {
  Cooldown,
  createMemoryStorage,
  useCooldown,
  useCooldownProgress,
  type ServerCooldownState,
} from '../src'
import { useSyncExternalStoreShim } from '../src/use-sync-external-store'

const major = Number(React.version.split('.')[0])

/** hydrateRoot on 18+, ReactDOM.hydrate on 17. */
async function hydrate(container: HTMLElement, element: React.ReactElement) {
  if (major >= 18) {
    const client = 'react-dom/client'
    const { hydrateRoot } = await import(/* @vite-ignore */ client)
    let root: { unmount(): void }
    await act(async () => {
      root = hydrateRoot(container, element)
    })
    return () => root.unmount()
  }
  const legacy = ReactDOM as unknown as {
    hydrate(el: React.ReactElement, c: HTMLElement): void
    unmountComponentAtNode(c: HTMLElement): void
  }
  await act(async () => {
    legacy.hydrate(element, container)
  })
  return () => legacy.unmountComponentAtNode(container)
}

describe(`React ${React.version}`, () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(1_000_000)
  })
  afterEach(() => vi.useRealTimers())

  function Example(props: { storage: ReturnType<typeof createMemoryStorage>; serverState?: ServerCooldownState; onResend?: () => void }) {
    return (
      <Cooldown.Root
        storageKey="otp"
        storage={props.storage}
        serverState={props.serverState}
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

  it('renders, counts down and announces', async () => {
    const onResend = vi.fn()
    render(<Example storage={createMemoryStorage()} onResend={onResend} />)
    const button = screen.getByRole('button')
    expect(button.getAttribute('data-state')).toBe('idle')

    await act(async () => {
      fireEvent.click(button)
    })
    expect(onResend).toHaveBeenCalledTimes(1)
    expect(button.textContent).toContain('Resend in 0:05')
    expect(screen.getByRole('status').textContent).toContain('5 seconds')

    act(() => {
      vi.advanceTimersByTime(5_000)
    })
    expect(button.getAttribute('data-state')).toBe('ready')
    expect(button.textContent).toContain('Resend code')
  })

  it('asChild renders the child element', () => {
    render(
      <Cooldown.Root storageKey="link" storage={createMemoryStorage()}>
        <Cooldown.Trigger asChild>
          <a href="#resend">Resend</a>
        </Cooldown.Trigger>
      </Cooldown.Root>,
    )
    const link = screen.getByText('Resend')
    expect(link.tagName).toBe('A')
    expect(link.getAttribute('data-state')).toBe('idle')
  })

  it('useCooldownProgress follows the countdown', () => {
    const storage = createMemoryStorage()
    function Bar() {
      const cd = useCooldown({ storageKey: 'bar', storage, duration: 10, autoStart: true })
      return <span data-testid="p">{useCooldownProgress(cd).toFixed(2)}</span>
    }
    render(<Bar />)
    act(() => {
      vi.advanceTimersByTime(5_000)
    })
    expect(screen.getByTestId('p').textContent).toBe('0.50')
  })

  it('SSR renders hydrating by default', () => {
    const storage = createMemoryStorage()
    storage.set('otp', { startedAt: 1_000_000, endsAt: 1_005_000, attempt: 1 })
    expect(renderToString(<Example storage={storage} />)).toContain('data-state="hydrating"')
  })

  it('SSR with serverState, then hydrates without errors', async () => {
    const cooldown = { startedAt: 1_000_000, endsAt: 1_020_000, attempt: 1 }
    const serverState = { cooldown, now: 1_000_000 }
    const storage = createMemoryStorage()
    storage.set('otp', cooldown)

    const html = renderToString(<Example storage={storage} serverState={serverState} />)
    expect(html).toContain('data-remaining="20"')

    vi.setSystemTime(1_002_000) // the page reaches the browser 2s later
    const container = document.createElement('div')
    container.innerHTML = html
    document.body.appendChild(container)
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
    const unmount = await hydrate(container, <Example storage={storage} serverState={serverState} />)
    expect(errors).not.toHaveBeenCalled()
    expect(container.querySelector('button')!.getAttribute('data-remaining')).toBe('18')
    act(() => unmount())
    container.remove()
  })
})

describe('useSyncExternalStoreShim', () => {
  function createCounter() {
    let value = 0
    const listeners = new Set<() => void>()
    return {
      get: () => value,
      inc() {
        value++
        listeners.forEach(l => l())
      },
      subscribe(l: () => void) {
        listeners.add(l)
        return () => listeners.delete(l)
      },
    }
  }

  it('uses the server snapshot on the server, the real one on the client', () => {
    const counter = createCounter()
    counter.inc()
    function View() {
      const v = useSyncExternalStoreShim(counter.subscribe, counter.get, () => -1)
      return <b>{v}</b>
    }
    expect(renderToString(<View />)).toContain('-1')
    render(<View />)
    expect(screen.getByText('1')).toBeTruthy()

    act(() => counter.inc())
    expect(screen.getByText('2')).toBeTruthy()
  })

  it('catches a change made between render and subscribe', () => {
    const counter = createCounter()
    function View() {
      const v = useSyncExternalStoreShim(counter.subscribe, counter.get, () => 0)
      // Changes the store after render, before the subscribe effect runs
      React.useLayoutEffect(() => {
        if (counter.get() === 0) counter.inc()
      }, [])
      return <b>{v}</b>
    }
    render(<View />)
    expect(screen.getByText('1')).toBeTruthy()
  })
})
