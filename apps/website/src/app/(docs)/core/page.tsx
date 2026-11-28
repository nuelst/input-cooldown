import { Code } from '@/components/code'
import { DocHeader, H2, PropsTable } from '@/components/prose'

export const metadata = { title: 'Core & storage' }

export default function Page() {
  return (
    <>
      <DocHeader
        title="Core & storage"
        lead="The store has no React in it. Import it from input-cooldown/core to use it with any framework, or plug in your own storage."
      />

      <H2>createCooldownStore()</H2>
      <p>Same options as useCooldown(). Exposes the useSyncExternalStore contract.</p>
      <Code
        code={`
import { createCooldownStore } from 'input-cooldown/core'

const store = createCooldownStore({ storageKey: 'otp', duration: 30, onResend: send })

const unsubscribe = store.subscribe(() => {
  const { status, remaining } = store.getSnapshot()
  button.textContent = status === 'counting' ? \`Resend in \${remaining}s\` : 'Resend'
  button.ariaDisabled = String(!store.getSnapshot().canResend)
})
button.onclick = () => store.trigger()`}
      />
      <p>
        Timers and listeners only run while there is at least one subscriber. Unsubscribe
        everything and the store goes idle.
      </p>

      <H2>Storage adapters</H2>
      <PropsTable
        rows={[
          { name: 'createLocalStorage(prefix?)', type: 'StorageAdapter', default: "'input-cooldown:'", description: 'The default. Falls back to memory when localStorage throws.' },
          { name: 'createMemoryStorage()', type: 'StorageAdapter', description: 'Per-page only. Good for tests and demos.' },
        ]}
      />

      <H2>Custom adapter</H2>
      <p>
        Implement <code>get</code>, <code>set</code>, <code>remove</code> and optionally{' '}
        <code>subscribe</code>. Here is one that uses <code>sessionStorage</code>, so the
        state is per tab:
      </p>
      <Code
        code={`
import type { StorageAdapter } from 'input-cooldown/core'

export const sessionAdapter: StorageAdapter = {
  get: key => {
    try {
      return JSON.parse(sessionStorage.getItem(key) ?? 'null')
    } catch {
      return null
    }
  },
  set: (key, value) => sessionStorage.setItem(key, JSON.stringify(value)),
  remove: key => sessionStorage.removeItem(key),
}`}
      />
      <p>
        Pass the same adapter instance every render (define it at module level). A new
        adapter means a new store.
      </p>

      <H2>Helpers</H2>
      <PropsTable
        rows={[
          { name: 'formatRemaining(s)', type: 'string', description: '75 → "1:15".' },
          { name: 'durationFor(duration, attempt)', type: 'number', description: 'Seconds for a given attempt of a backoff schedule.' },
          { name: 'remainingMs(state, now)', type: 'number', description: 'Milliseconds left, clamped against clock changes.' },
        ]}
      />
    </>
  )
}
