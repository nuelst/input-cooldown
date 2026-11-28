import { Code } from '@/components/code'
import { DocHeader, H2 } from '@/components/prose'

export const metadata = { title: 'SSR & Next.js' }

export default function Page() {
  return (
    <>
      <DocHeader
        title="SSR & Next.js"
        lead="The server can't read localStorage, so every cooldown renders as hydrating on the server and during hydration, then switches to its real state."
      />
      <H2>Render the hydrating state</H2>
      <p>
        Show a placeholder with the same size as the label, so nothing shifts when the
        real state arrives:
      </p>
      <Code
        code={`
<Cooldown.Trigger>
  {cd =>
    cd.status === 'hydrating' ? <span className="skeleton">Resend code</span>
    : cd.status === 'counting' ? <>Resend in <Cooldown.Value /></>
    : 'Resend code'
  }
</Cooldown.Trigger>`}
      />
      <H2>App Router</H2>
      <p>
        The React entry already starts with <code>&apos;use client&apos;</code>. Import it
        in any client component. The core (<code>input-cooldown/core</code>) does not touch{' '}
        <code>window</code> at import time, so it is safe on the server too.
      </p>
      <H2>Why not render the count on the server?</H2>
      <p>
        Server and client clocks differ, so the server HTML would rarely match the first
        client render. A cookie-based adapter that renders <code>counting</code> on the
        server is on the roadmap.
      </p>
    </>
  )
}
