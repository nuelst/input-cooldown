import { Code } from '@/components/code'
import { Callout, DocHeader, H2 } from '@/components/prose'

export const metadata = { title: 'Server-driven cooldown' }

export default function Page() {
  return (
    <>
      <DocHeader
        title="Server-driven cooldown"
        lead="The server enforces the real limit. Let it tell the client how long to wait."
      />

      <H2>Return retryAfter from onResend</H2>
      <Code
        code={`
<Cooldown.Root
  storageKey={\`otp:\${email}\`}
  duration={30}
  onResend={async () => {
    const res = await fetch('/api/otp/resend', {
      method: 'POST',
      body: JSON.stringify({ email }),
    })
    if (res.status === 429) {
      return { retryAfter: Number(res.headers.get('Retry-After') ?? 30) }
    }
    if (!res.ok) throw new Error('Could not send the code')
    const { nextAllowedAt } = await res.json()
    return { endsAt: nextAllowedAt }
  }}
/>`}
      />
      <ul>
        <li>Nothing returned: <code>duration</code> is used.</li>
        <li><code>{'{ retryAfter }'}</code>: seconds from now.</li>
        <li><code>{'{ endsAt }'}</code>: an epoch ms timestamp.</li>
        <li>Thrown error: status <code>error</code>. No attempt is counted, and the user can retry right away.</li>
      </ul>

      <H2>Start without sending</H2>
      <p>
        If the first code is sent by a different request, such as the signup form, start
        the cooldown yourself:
      </p>
      <Code
        code={`
const cd = useCooldown({ storageKey: \`otp:\${email}\` })

const { retryAfter } = await api.signup(form)
cd.start({ retryAfter })`}
      />
      <Callout>
        <code>start({'{ countAttempt: false }'})</code> extends the current cooldown
        without using up an attempt.
      </Callout>
    </>
  )
}
