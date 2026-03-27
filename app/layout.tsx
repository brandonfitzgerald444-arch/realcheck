import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'RealCheck — Photo Authenticity Analyzer',
  description: 'Find out if a dating profile photo has been retouched or AI-generated.',
  metadataBase: new URL('https://realcheck.app'),
  openGraph: {
    title: 'RealCheck',
    description: 'Is that dating profile photo real? Find out instantly.',
    url: 'https://realcheck.app',
    siteName: 'RealCheck',
    type: 'website',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
