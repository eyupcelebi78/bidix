import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Giriş yap',
  description: 'Bidix hesabına giriş yap; tekliflerini, müşterilerini ve ürünlerini tek yerden yönet.',
  alternates: { canonical: '/login' },
  robots: { index: false, follow: true },
}

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children
}
