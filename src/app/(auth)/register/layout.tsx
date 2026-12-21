import type { Metadata } from 'next'
import { DEFAULT_OG_IMAGE } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Ücretsiz hesap oluştur',
  description:
    'Bidix ücretsiz hesabıyla tekliflerini sakla, müşteri ve ürün listeni yönet, firma kaşeni ekle, teklif onaylarını takip et.',
  alternates: { canonical: '/register' },
  openGraph: { url: '/register', images: [DEFAULT_OG_IMAGE] },
}

export default function RegisterLayout({ children }: { children: React.ReactNode }) {
  return children
}
