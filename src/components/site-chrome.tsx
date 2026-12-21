import Link from 'next/link'
import { ThemeToggle } from '@/components/theme-toggle'

/** Herkese açık sayfaların (rehber vb.) üst çubuğu. */
export function SiteHeader() {
  return (
    <header className="border-b bg-background">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="flex size-6 items-center justify-center rounded-md bg-emerald-600 text-[13px] font-bold text-white">B</span>
          Bidix
        </Link>
        <nav className="flex items-center gap-1 text-sm">
          <Link href="/rehber" className="rounded-full px-2 py-1.5 text-muted-foreground hover:text-foreground sm:px-3">
            Rehber
          </Link>
          <ThemeToggle />
          <Link href="/login" className="hidden rounded-full px-3 py-1.5 text-muted-foreground hover:text-foreground sm:inline">
            Giriş yap
          </Link>
          <Link href="/" className="rounded-full bg-emerald-600 px-3.5 py-1.5 font-medium text-white hover:bg-emerald-700">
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
        <nav className="flex gap-4">
          <Link href="/" className="hover:text-foreground">Teklif hazırla</Link>
          <Link href="/rehber" className="hover:text-foreground">Rehber</Link>
          <Link href="/register" className="hover:text-foreground">Kaydol</Link>
        </nav>
      </div>
    </footer>
  )
}
