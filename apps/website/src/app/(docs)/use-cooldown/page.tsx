import { Code } from '@/components/code'
import { DocHeader, H2, PropsTable } from '@/components/prose'

export const metadata = { title: 'useCooldown()' }

export default function Page() {
  return (
    <>
      <DocHeader
        title="useCooldown()"
        lead="The hook behind the components. Use it directly to build your own UI, or to share one cooldown across several parts of the page."
      />
      <Code
        code={`
import { useCooldown } from 'input-cooldown'

const cd = useCooldown({
  storageKey: \`otp:\${email}\`,
  duration: [30, 60, 120],
  maxAttempts: 5,
  onResend: () => api.resend(email),
})

<button onClick={cd.trigger} aria-disabled={!cd.canResend}>
  {cd.status === 'counting' ? \`Resend in \${cd.remaining}s\` : 'Resend'}
</button>`}
      />

      <H2>Options</H2>
      <PropsTable
        rows={[
          { name: 'storageKey', type: 'string', description: 'Persistence and sync key. Required. Not `key`, which React reserves.' },
          { name: 'duration', type: 'number | number[]', default: '30', description: 'Seconds. An array is a backoff schedule per attempt; the last value repeats.' },
          { name: 'maxAttempts', type: 'number', description: 'Max number of sends. Then status becomes exhausted.' },
          { name: 'onResend', type: '() => void | ResendResult | Promise<…>', description: 'Sends the code. Return { retryAfter } or { endsAt } to override the duration. Throw to enter the error state.' },
          { name: 'autoStart', type: 'boolean', default: 'false', description: 'Start counting on mount if nothing is persisted. For pages opened right after a send.' },
          { name: 'expiresAfter', type: 'number', default: '900', description: 'Seconds after the end before the attempt count is forgotten.' },
          { name: 'storage', type: 'StorageAdapter', default: 'localStorage', description: 'Where state lives. See Core & storage.' },
          { name: 'onReady', type: '() => void', description: 'Called when a countdown this store watched reaches ready.' },
          { name: 'onError', type: '(error: unknown) => void', description: 'Called when onResend throws.' },
          { name: 'now', type: '() => number', default: 'Date.now', description: 'Clock override, for tests.' },
        ]}
      />

      <H2>Returns</H2>
      <PropsTable
        rows={[
          { name: 'status', type: "'hydrating' | 'idle' | 'loading' | 'counting' | 'ready' | 'error' | 'exhausted'", description: 'Current state.' },
          { name: 'remaining', type: 'number', description: 'Whole seconds left (rounded up). 0 when not counting.' },
          { name: 'canResend', type: 'boolean', description: 'True in idle, ready and error.' },
          { name: 'attempt', type: 'number', description: 'Sends so far.' },
          { name: 'attemptsLeft', type: 'number | null', description: 'null without maxAttempts.' },
          { name: 'startedAt / endsAt', type: 'number | null', description: 'Epoch ms. Use them for smooth progress animations.' },
          { name: 'error', type: 'unknown', description: 'What onResend threw, in the error state.' },
          { name: 'trigger()', type: '() => Promise<boolean>', description: 'Calls onResend, then starts the cooldown. Ignored when canResend is false. Resolves to whether it sent.' },
          { name: 'start(opts?)', type: '({ retryAfter?, endsAt?, countAttempt? }) => void', description: 'Starts a cooldown without calling onResend.' },
          { name: 'reset()', type: '() => void', description: 'Forgets everything for this key.' },
        ]}
      />

      <H2>Changing the key</H2>
      <p>
        When <code>storageKey</code> or <code>storage</code> change, the hook switches to
        that cooldown&apos;s state. Other options are read on every render without
        resetting anything.
      </p>
    </>
  )
}
