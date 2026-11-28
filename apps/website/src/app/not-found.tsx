'use client'

// Requests that never matched a locale (rare: the middleware handles almost all).
export default function NotFound() {
  return (
    <html lang="en">
      <body style={{ fontFamily: 'system-ui', padding: 32 }}>
        <h1>404</h1>
        <a href="/">input-cooldown</a>
      </body>
    </html>
  )
}
