'use client'

import { OtpVerification } from '@/registry/otp-verification'
import { ResendButton } from '@/registry/resend-button'

const fakeSend = () => new Promise<void>(r => setTimeout(r, 600))

/** The two registry items, rendered with the site's shadcn Button and InputOTP. */
export function ShadcnDemo({ item }: { item: 'otp-verification' | 'resend-button' }) {
  return (
    <div className="shadcn-preview my-6 flex min-h-40 items-center justify-center rounded-xl border border-line bg-subtle p-8">
      {item === 'otp-verification' ? (
        <OtpVerification email="ana@example.com" onVerify={code => code === '123456'} onResend={fakeSend} />
      ) : (
        <ResendButton storageKey="shadcn-demo" duration={[10, 20, 40]} maxAttempts={4} onResend={fakeSend} />
      )}
    </div>
  )
}
