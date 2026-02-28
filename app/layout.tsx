import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'ME Performance | Ozellar',
  description: 'Main Engine Performance Dashboard',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
