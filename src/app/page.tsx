import { HomeApp } from '@/components/home/home-app'
import { SeoContent } from '@/components/home/seo-content'

// Giriş yapmış kullanıcılar middleware'de /dashboard'a yönlendirilir;
// bu sayfa yalnızca ziyaretçiye, doğrudan kullanılabilir teklif aracını
// ve altında ürünü anlatan (arama motorları için de) bir bölümü gösterir.
// Rehber listesi için 5 dakikada bir tazelenir.
export const revalidate = 300

export default function HomePage() {
  return (
    <>
      <HomeApp />
      <SeoContent />
    </>
  )
}
