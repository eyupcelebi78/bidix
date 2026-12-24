import Link from 'next/link'
import { ThemeToggle } from '@/components/theme-toggle'

/** Herkese açık sayfaların (rehber vb.) üst çubuğu. */
export function SiteHeader() {
  return (
    <header className="border-b bg-background">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-2 px-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="flex size-6 items-center justify-center rounded-md bg-emerald-700 text-[13px] font-bold text-white">B</span>
          Bidix
        </Link>
        <nav className="flex items-center gap-0.5 text-sm sm:gap-1">
          <Link href="/rehber" className="rounded-full px-1.5 py-1.5 text-muted-foreground hover:text-foreground sm:px-3">
            Rehber
          </Link>
          <Link href="/araclar" className="rounded-full px-1.5 py-1.5 text-muted-foreground hover:text-foreground sm:px-3">
            Araçlar
          </Link>
          <span className="max-[379px]:hidden">
            <ThemeToggle />
          </span>
          <Link href="/login" className="hidden rounded-full px-3 py-1.5 text-muted-foreground hover:text-foreground sm:inline">
            Giriş yap
          </Link>
          <Link href="/?teklif=1" className="whitespace-nowrap rounded-full bg-emerald-700 px-3 py-1.5 font-medium text-white hover:bg-emerald-800 sm:px-3.5">
            Teklif hazırla
          </Link>
        </nav>
      </div>
    </header>
  )
}

export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-3 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:px-6">
        <span>© {new Date().getFullYear()} Bidix · Online fiyat teklifi hazırlama</span>
        <nav className="flex flex-wrap justify-center gap-x-4 gap-y-2">
          <Link href="/" className="hover:text-foreground">Teklif hazırla</Link>
          <Link href="/rehber" className="hover:text-foreground">Rehber</Link>
          <Link href="/araclar" className="hover:text-foreground">Ücretsiz araçlar</Link>
          <Link href="/fiyat-teklifi-ornegi" className="hover:text-foreground">Teklif örneği</Link>
          <Link href="/proforma-fatura-ornegi" className="hover:text-foreground">Proforma örneği</Link>
          <Link href="/register" className="hover:text-foreground">Kaydol</Link>
          <Link href="/gizlilik" className="hover:text-foreground">Gizlilik</Link>
        </nav>
      </div>
    </footer>
  )
}
