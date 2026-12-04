'use client'

import { defineCooldownElement, type CooldownButtonElement } from 'input-cooldown/element'
import { useEffect, useRef } from 'react'

declare module 'react' {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace JSX {
    interface IntrinsicElements {
      'cooldown-button': React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> & {
        'storage-key'?: string
        duration?: string
        'max-attempts'?: string
        announce?: boolean
      }
    }
  }
}

/** The real <cooldown-button>, with localStorage: reload and it keeps counting. */
export function ElementDemo() {
  const ref = useRef<CooldownButtonElement>(null)
  useEffect(() => {
    if (ref.current) ref.current.onResend = () => new Promise(r => setTimeout(r, 600))
    defineCooldownElement()
  }, [])

  return (
    <div className="my-6 flex items-center gap-3 rounded-xl border border-line bg-subtle p-4 font-mono text-sm">
      <cooldown-button ref={ref} storage-key="element-demo" duration="10,20,40" max-attempts="4" announce>
        <button className="btn">
          <span data-cooldown-show="idle ready error">Resend code</span>
          <span data-cooldown-show="loading" hidden>Sending…</span>
          <span data-cooldown-show="counting" hidden>
            Resend in <span data-cooldown-value>0:00</span>
          </span>
          <span data-cooldown-show="exhausted" hidden>No attempts left</span>
        </button>
      </cooldown-button>
      <span className="text-faint">{'<cooldown-button duration="10,20,40" max-attempts="4">'}</span>
    </div>
  )
}
