import { DocHeader, H2 } from '@/components/prose'

export const metadata = { title: 'Accessibility' }

export default function Page() {
  return (
    <>
      <DocHeader
        title="Accessibility"
        lead="A countdown is easy to make noisy or unreachable for assistive tech. These are the defaults."
      />
      <H2>aria-disabled, not disabled</H2>
      <p>
        A <code>disabled</code> button leaves the tab order and screen readers skip it, so
        users never learn that a resend exists. The trigger uses{' '}
        <code>aria-disabled</code>. It stays focusable, and it ignores clicks while it
        can&apos;t resend.
      </p>
      <H2>Announce changes, not seconds</H2>
      <p>
        A live region that updates every second floods screen readers.{' '}
        <code>Cooldown.Value</code> is not a live region. <code>Cooldown.Announcer</code>{' '}
        speaks once when counting starts, when the button is ready, on error and when
        attempts run out.
      </p>
      <H2>Readable label</H2>
      <p>
        Put <code>Cooldown.Value</code> inside the trigger. Its accessible name then
        includes the time left, such as “Resend in 0:12”, when the user focuses it.
      </p>
      <H2>Loading</H2>
      <p>
        While <code>onResend</code> runs, the trigger sets <code>aria-busy</code> and
        ignores clicks, so double clicks never send twice.
      </p>
    </>
  )
}
