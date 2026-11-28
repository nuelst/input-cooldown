import { Code } from '@/components/code'
import { DocHeader, H2, PropsTable } from '@/components/prose'

export const metadata = { title: 'Components' }

export default function Page() {
  return (
    <>
      <DocHeader
        title="Components"
        lead="Unstyled parts that compose like Radix primitives. Every part also accepts a render function as children."
      />
      <Code
        code={`
<Cooldown.Root storageKey="otp" onResend={send}>
  <Cooldown.Trigger>
    {cd => (cd.status === 'counting' ? <>Wait <Cooldown.Value /></> : 'Resend')}
  </Cooldown.Trigger>
  <Cooldown.Announcer />
</Cooldown.Root>`}
      />

      <H2>Cooldown.Root</H2>
      <p>
        Provides the state to the parts inside. Pass the{' '}
        <a href="/use-cooldown/">useCooldown options</a> to let it own the state, or{' '}
        <code>cooldown</code> to share one you created.
      </p>
      <PropsTable
        rows={[
          { name: '...options', type: 'UseCooldownOptions', description: 'Same as useCooldown().' },
          { name: 'cooldown', type: 'CooldownApi', description: 'An existing cooldown. Mutually exclusive with options.' },
          { name: 'children', type: 'ReactNode | (cd) => ReactNode', description: 'Content, or a render function.' },
        ]}
      />

      <H2>Cooldown.Trigger</H2>
      <p>
        A native <code>&lt;button type=&quot;button&quot;&gt;</code>. It takes every button
        prop and forwards its ref. A click calls <code>trigger()</code> unless you call{' '}
        <code>preventDefault()</code> in your <code>onClick</code>.
      </p>
      <PropsTable
        rows={[
          { name: 'children', type: 'ReactNode | (cd) => ReactNode', description: 'Label, or a render function.' },
          { name: 'disabled', type: 'boolean', description: 'Blocks it like a cooldown does (still focusable).' },
        ]}
      />
      <table className="props attrs">
        <thead>
          <tr><th>Attribute</th><th>Values</th></tr>
        </thead>
        <tbody>
          <tr><td><code>data-state</code></td><td>the current status</td></tr>
          <tr><td><code>data-remaining</code></td><td>seconds left, while counting</td></tr>
          <tr><td><code>aria-disabled</code></td><td><code>true</code> when it can&apos;t resend</td></tr>
          <tr><td><code>aria-busy</code></td><td><code>true</code> while loading</td></tr>
        </tbody>
      </table>

      <H2>Cooldown.Value</H2>
      <p>A <code>&lt;span&gt;</code> with the remaining time, using tabular numbers.</p>
      <PropsTable
        rows={[
          { name: 'format', type: '(seconds: number) => ReactNode', default: 'formatRemaining', description: 'Default output is m:ss, e.g. 0:09.' },
        ]}
      />

      <H2>Cooldown.Announcer</H2>
      <p>
        A visually hidden polite live region. It speaks when the status changes, never
        every second.
      </p>
      <PropsTable
        rows={[
          { name: 'messages', type: 'Partial<Record<Status, string | ((cd) => string) | null>>', description: 'Override or silence (null) messages per status.' },
        ]}
      />
      <Code
        code={`
<Cooldown.Announcer
  messages={{
    counting: cd => \`Você pode pedir um novo código em \${cd.remaining} segundos.\`,
    ready: 'Você já pode pedir um novo código.',
  }}
/>`}
      />

      <H2>useCooldownContext()</H2>
      <p>Reads the nearest Root&apos;s state, to build custom parts.</p>
    </>
  )
}
