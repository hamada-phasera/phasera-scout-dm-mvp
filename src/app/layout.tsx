import type { Metadata } from 'next'
import { Noto_Sans_JP, JetBrains_Mono, Manrope, Instrument_Serif } from 'next/font/google'
import { SPEC } from '@/lib/spec'
import './globals.css'

const jp = Noto_Sans_JP({ variable: '--font-jp', subsets: ['latin'], weight: ['400', '500', '600', '700'] })
const mono = JetBrains_Mono({ variable: '--font-mono', subsets: ['latin'], weight: ['400', '500'] })
const display = Manrope({ variable: '--font-display', subsets: ['latin'], weight: ['500', '600', '700', '800'] })
const serif = Instrument_Serif({ variable: '--font-serif', subsets: ['latin'], weight: '400', style: 'italic' })

export const metadata: Metadata = {
  title: `${SPEC.name} | Phasera`,
  description: SPEC.tagline,
  robots: { index: false, follow: false },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja" className={`${jp.variable} ${mono.variable} ${display.variable} ${serif.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  )
}
