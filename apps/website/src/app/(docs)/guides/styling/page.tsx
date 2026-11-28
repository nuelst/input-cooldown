import { Code } from '@/components/code'
import { DocHeader, H2 } from '@/components/prose'

export const metadata = { title: 'Styling' }

export default function Page() {
  return (
    <>
      <DocHeader title="Styling" lead="No CSS ships with the package. Target the attributes it sets." />

      <H2>Plain CSS</H2>
      <Code
        lang="css"
        code={`
.resend[aria-disabled='true'] { opacity: 0.5; cursor: not-allowed; }
.resend[data-state='loading'] { cursor: progress; }
.resend[data-state='error'] { color: var(--red); }`}
      />

      <H2>Tailwind</H2>
      <Code
        code={`
<Cooldown.Trigger
  className="text-sm font-medium text-blue-600
             aria-disabled:text-neutral-400 aria-disabled:cursor-not-allowed
             data-[state=error]:text-red-600"
/>`}
      />

      <H2>Smooth progress</H2>
      <p>
        <code>remaining</code> changes once per second. For a bar or ring, animate from{' '}
        <code>startedAt</code> to <code>endsAt</code> in <code>requestAnimationFrame</code>.
        No extra re-renders reach the store.
      </p>
      <Code
        code={`
function Progress() {
  const { status, startedAt, endsAt } = useCooldownContext()
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (status !== 'counting' || !startedAt || !endsAt) return
    let raf = 0
    const loop = () => {
      const p = (Date.now() - startedAt) / (endsAt - startedAt)
      ref.current?.style.setProperty('--p', String(Math.min(1, p)))
      if (p < 1) raf = requestAnimationFrame(loop)
    }
    loop()
    return () => cancelAnimationFrame(raf)
  }, [status, startedAt, endsAt])

  return <div ref={ref} className="bar" style={{ transform: 'scaleX(var(--p))' }} />
}`}
      />
    </>
  )
}
