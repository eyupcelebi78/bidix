import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Ücretsiz hesap oluştur',
  description:
    'Bidix ücretsiz hesabıyla tekliflerini sakla, müşteri ve ürün listeni yönet, firma kaşeni ekle, teklif onaylarını takip et.',
  alternates: { canonical: '/register' },
  openGraph: { url: '/register' },
}

export default function RegisterLayout({ children }: { children: React.ReactNode }) {
  return children
}
