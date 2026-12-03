import { act } from '@testing-library/react'
import * as React from 'react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'

import {
  Cooldown,
  cooldownCookie,
  cooldownCookieName,
  createCookieStorage,
  getServerCooldown,
  parseCooldownCookie,
  serializeCooldownCookie,
  type ServerCooldownState,
} from '../src'

const clearCookies = () => {
  for (const part of document.cookie.split('; ')) {
    const name = part.split('=')[0]
    if (name) document.cookie = `${name}=; Path=/; Max-Age=0`
  }
}

describe('cookie helpers', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(1_000_000)
    clearCookies()
  })
  afterEach(() => vi.useRealTimers())

  const state = { startedAt: 1_000_000, endsAt: 1_030_000, attempt: 2 }

  it('makes a valid cookie name from any key', () => {
    const name = cooldownCookieName("otp:ana+test@mail.com (it's me)")
    expect(name).toMatch(/^input-cooldown_[A-Za-z0-9%._~-]+$/)
    expect(cooldownCookieName('k', 'app_')).toBe('app_k')
  })

  it('parses only well-formed values', () => {
    expect(parseCooldownCookie('1000000.1030000.2')).toEqual(state)
    for (const bad of [undefined, '', 'x', '1.2', '1.2.x', '1.2.3.4']) {
      expect(parseCooldownCookie(bad)).toBeNull()
    }
  })

  it('builds the cookie as an object and as a Set-Cookie header', () => {
    expect(cooldownCookie('otp', state)).toEqual({
      name: 'input-cooldown_otp',
      value: '1000000.1030000.2',
      path: '/',
      maxAge: 30 + 900,
      sameSite: 'lax',
    })
    expect(serializeCooldownCookie('otp', state, { secure: true, expiresAfter: 60 })).toBe(
      'input-cooldown_otp=1000000.1030000.2; Path=/; Max-Age=90; SameSite=Lax; Secure',
    )
  })

  it('reads it on the server, and drops it once expired', () => {
    const jar = new Map([['input-cooldown_otp', '1000000.1030000.2']])
    expect(getServerCooldown('otp', n => jar.get(n))).toEqual({ cooldown: state, now: 1_000_000 })
    vi.setSystemTime(1_030_000 + 901_000)
    expect(getServerCooldown('otp', n => jar.get(n)).cooldown).toBeNull()
    expect(getServerCooldown('other', n => jar.get(n)).cooldown).toBeNull()
  })

  it('createCookieStorage round-trips through document.cookie', () => {
    const storage = createCookieStorage()
    const cb = vi.fn()
    storage.subscribe!('otp:a@b.c', cb)
    storage.set('otp:a@b.c', state)
    expect(document.cookie).toContain(`${cooldownCookieName('otp:a@b.c')}=1000000.1030000.2`)
    expect(createCookieStorage().get('otp:a@b.c')).toEqual(state) // another adapter, same cookie
    expect(cb).toHaveBeenCalledTimes(1)
    storage.remove('otp:a@b.c')
    expect(document.cookie).not.toContain(cooldownCookieName('otp:a@b.c'))
    expect(storage.get('otp:a@b.c')).toBeNull()
  })
})

describe('SSR with serverState', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    clearCookies()
  })
  afterEach(() => vi.useRealTimers())

  const storage = createCookieStorage()
  function Resend({ serverState }: { serverState?: ServerCooldownState }) {
    return (
      <Cooldown.Root storageKey="otp" storage={storage} duration={30} serverState={serverState}>
        <Cooldown.Trigger>
          {cd => (cd.status === 'counting' ? <>Resend in <Cooldown.Value /></> : 'Resend code')}
        </Cooldown.Trigger>
      </Cooldown.Root>
    )
  }

  it('renders the real state on the server and hydrates without a mismatch', async () => {
    // The user sent a code 10s ago; the cookie came with the request
    vi.setSystemTime(1_010_000)
    const cookie = '1000000.1030000.1'
    const serverState = getServerCooldown('otp', name => (name === 'input-cooldown_otp' ? cookie : undefined))

    const html = renderToString(<Resend serverState={serverState} />)
    expect(html).toContain('data-state="counting"')
    expect(html).toContain('data-remaining="20"')
    expect(html).toContain('0:20')

    // The browser hydrates 2s later, with the same cookie
    vi.setSystemTime(1_012_000)
    document.cookie = `input-cooldown_otp=${cookie}; Path=/`
    const container = document.createElement('div')
    container.innerHTML = html
    document.body.appendChild(container)
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
    const recoverable = vi.fn()
    let root!: ReturnType<typeof hydrateRoot>
    await act(async () => {
      root = hydrateRoot(container, <Resend serverState={serverState} />, { onRecoverableError: recoverable })
    })
    expect(recoverable).not.toHaveBeenCalled()
    expect(errors).not.toHaveBeenCalled()
    // …then shows the client's own time
    const button = container.querySelector('button')!
    expect(button.getAttribute('data-remaining')).toBe('18')
    act(() => root.unmount())
    container.remove()
  })

  it('without a cookie it renders idle (not hydrating) on the server', () => {
    vi.setSystemTime(1_000_000)
    const html = renderToString(<Resend serverState={getServerCooldown('otp', () => undefined)} />)
    expect(html).toContain('data-state="idle"')
    expect(html).toContain('Resend code')
  })
})
