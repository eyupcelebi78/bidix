import Link from 'next/link'
import { SiteFooter, SiteHeader } from '@/components/site-chrome'

export const metadata = { title: 'Sayfa bulunamadı', robots: { index: false } }

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-4 py-20 text-center">
        <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">404</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Bu sayfa bulunamadı</h1>
        <p className="mt-3 text-muted-foreground text-pretty">
          Aradığın sayfa taşınmış ya da silinmiş olabilir. Teklif hazırlamaya ya da rehberlere göz atmaya devam edebilirsin.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className="rounded-full bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-700">
            Teklif hazırla
          </Link>
          <Link href="/rehber" className="rounded-full border px-5 py-2.5 text-sm font-medium hover:bg-muted">
            Rehberler
          </Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
