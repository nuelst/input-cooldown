import Link from 'next/link'

import { Code } from '@/components/code'
import { Callout, DocHeader, H2 } from '@/components/prose'

export const metadata = { title: 'Getting Started' }

export default function Page() {
  return (
    <>
      <DocHeader
        title="Getting Started"
        lead="input-cooldown is a headless resend button for React. It persists, syncs across tabs and lets the server decide how long to wait."
      />

      <H2>Installation</H2>
      <Code code="npm install input-cooldown" lang="bash" title="Terminal" />
      <p>React 18 or newer. No other dependencies.</p>

      <H2>Render a cooldown</H2>
      <p>
        <code>Cooldown.Root</code> holds the state. <code>Cooldown.Trigger</code> is a
        native button that calls <code>onResend</code> and then starts the countdown.
      </p>
      <Code
        title="resend-code.tsx"
        code={`
import { Cooldown } from 'input-cooldown'

export function ResendCode() {
  return (
    <Cooldown.Root storageKey="otp:signup" duration={30} onResend={sendCode}>
      <Cooldown.Trigger>
        {cd =>
          cd.status === 'counting'
            ? <>Resend in <Cooldown.Value /></>
            : 'Resend code'
        }
      </Cooldown.Trigger>
      <Cooldown.Announcer />
    </Cooldown.Root>
  )
}`}
      />
      <Callout>
        <code>storageKey</code> identifies the cooldown. Include the recipient, such as{' '}
        <code>{'`otp:${email}`'}</code>, so changing the email starts fresh.
      </Callout>

      <H2>With input-otp</H2>
      <p>
        On a verify page the first code was already sent before the page opened. Use{' '}
        <code>autoStart</code> so the countdown starts right away.
      </p>
      <Code
        title="verify.tsx"
        code={`
import { OTPInput } from 'input-otp'
import { Cooldown } from 'input-cooldown'

export function Verify({ email }: { email: string }) {
  return (
    <form>
      <OTPInput maxLength={6} render={/* your slots */} />

      <Cooldown.Root
        storageKey={\`otp:\${email}\`}
        duration={[30, 60, 120]}
        maxAttempts={5}
        autoStart
        onResend={() => api.resend(email)}
      >
        <Cooldown.Trigger>
          {cd => (cd.status === 'counting' ? <>Resend in <Cooldown.Value /></> : 'Resend code')}
        </Cooldown.Trigger>
        <Cooldown.Announcer />
      </Cooldown.Root>
    </form>
  )
}`}
      />

      <H2>Use the hook</H2>
      <p>
        Need the state outside the button, for example to disable a form? Create it with{' '}
        <Link href="/use-cooldown/">useCooldown()</Link> and pass it down.
      </p>
      <Code
        code={`
const cooldown = useCooldown({ storageKey: 'otp', onResend: sendCode })

<Cooldown.Root cooldown={cooldown}>
  <Cooldown.Trigger>Resend</Cooldown.Trigger>
</Cooldown.Root>`}
      />
    </>
  )
}
