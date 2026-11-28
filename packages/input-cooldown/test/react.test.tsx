import { act, fireEvent, render, screen } from '@testing-library/react'
import * as React from 'react'
import { renderToString } from 'react-dom/server'

import { Cooldown, createMemoryStorage, useCooldown } from '../src'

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
