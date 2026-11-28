/**
 * Fake SMS/email API with its own rate limit, persisted across reloads,
 * so you can see the client following the server's Retry-After.
 */
const KEY = 'fake-server:next-allowed'

export class RateLimitError extends Error {
  constructor(public retryAfter: number) {
    super(`Too many requests. Retry after ${retryAfter}s.`)
  }
}

export async function sendCode(opts: { fail?: boolean; serverCooldown: number }) {
  await new Promise(r => setTimeout(r, 700))
  if (opts.fail) throw new Error('Network error')

  const nextAllowed = Number(localStorage.getItem(KEY) ?? 0)
  const now = Date.now()
  if (now < nextAllowed) throw new RateLimitError(Math.ceil((nextAllowed - now) / 1000))

  localStorage.setItem(KEY, String(now + opts.serverCooldown * 1000))
  return { code: String(Math.floor(100000 + Math.random() * 900000)) }
}

export function resetServer() {
  localStorage.removeItem(KEY)
}
