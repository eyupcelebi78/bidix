import { HomeApp } from '@/components/home/home-app'

// Giriş yapmış kullanıcılar middleware'de /dashboard'a yönlendirilir;
// bu sayfa yalnızca ziyaretçiye, doğrudan kullanılabilir teklif aracını gösterir.
export default function HomePage() {
  return <HomeApp />
}
