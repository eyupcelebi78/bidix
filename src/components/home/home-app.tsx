'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { PanelLeft } from 'lucide-react'
import { toast } from 'sonner'
import { ThemeToggle } from '@/components/theme-toggle'
import dynamic from 'next/dynamic'
import { QuoteComposer } from '@/components/home/quote-composer'
import { HistoryList } from '@/components/home/history-list'
import type { DemoHistoryQuote } from '@/lib/demo-history-types'

const HistoryDrawer = dynamic(() => import('./history-drawer'), { ssr: false })

/**
 * Ana sayfa kabuğu: solda ziyaretçinin son 2 gündeki teklifleri (varsa),
 * ortada teklif kâğıdı. Geçmişten bir teklif seçmek, kâğıdı o teklifle
 * yeniden kurar (key ile).
 */
export function HomeApp() {
  const [history, setHistory] = useState<DemoHistoryQuote[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [composer, setComposer] = useState<{ key: number; quote: DemoHistoryQuote | null }>({ key: 0, quote: null })
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [drawerUsed, setDrawerUsed] = useState(false)

  useEffect(() => {
    let alive = true
    fetch('/api/demo/history', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : { quotes: [] }))
      .then((d) => alive && setHistory(Array.isArray(d.quotes) ? d.quotes : []))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])

  const open = (quote: DemoHistoryQuote | null) => {
    setActiveId(quote?.id ?? null)
    setComposer((c) => ({ key: c.key + 1, quote }))
    setDrawerOpen(false)
    window.scrollTo({ top: 0 })
  }

  const onGenerated = useCallback((q: DemoHistoryQuote) => {
    setHistory((h) => [q, ...h.filter((x) => x.id !== q.id)])
    setActiveId(q.id)
  }, [])

  const remove = async (q: DemoHistoryQuote) => {
    const before = history
    setHistory((h) => h.filter((x) => x.id !== q.id))
    if (history.length <= 1) setDrawerOpen(false)
    if (activeId === q.id) open(null)
    try {
      const res = await fetch(`/api/demo/history?id=${q.id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error()
      toast('Teklif listeden kaldırıldı.')
    } catch {
      setHistory(before)
      toast.error('Teklif kaldırılamadı, tekrar dene.')
    }
  }

  const hasHistory = history.length > 0
  const list = (
    <HistoryList quotes={history} activeId={activeId} onSelect={open} onDelete={remove} onNew={() => open(null)} />
  )

  return (
    <div className="flex min-h-dvh">
      {hasHistory && (
        <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 border-r bg-background animate-in fade-in duration-300 motion-reduce:animate-none md:block">
          <div className="flex h-14 items-center px-6">
            <Logo />
          </div>
          <div className="h-[calc(100dvh-3.5rem)]">{list}</div>
        </aside>
      )}

      <div className="flex min-w-0 flex-1 flex-col bg-muted/40 dark:bg-background">
        <header className="flex h-14 shrink-0 items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-1">
            {hasHistory && (
              <button
                type="button"
                onClick={() => {
                  setDrawerUsed(true)
                  setDrawerOpen(true)
                }}
                aria-label="Geçmiş teklifler"
                className="-ml-2 flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground md:hidden"
              >
                <PanelLeft className="size-5" />
              </button>
            )}
            <span className={hasHistory ? 'md:invisible' : undefined}>
              <Logo />
            </span>
          </div>
          <nav className="flex items-center gap-1 text-sm">
            <Link href="/rehber" className="rounded-full px-2 py-1.5 text-muted-foreground transition-colors hover:text-foreground sm:px-3">
              Rehber
            </Link>
            <span className="hidden sm:block">
              <ThemeToggle />
            </span>
            <Link href="/login" className="whitespace-nowrap rounded-full px-2 py-1.5 sm:px-3 text-muted-foreground transition-colors hover:text-foreground">
              Giriş yap
            </Link>
            <Link data-track="cta_register" href="/register" className="whitespace-nowrap rounded-full border bg-background px-3.5 py-1.5 font-medium transition-colors hover:bg-muted">
              Kaydol
            </Link>
          </nav>
        </header>

        <main className="flex flex-1 flex-col px-4 pb-10 pt-8 sm:px-6 md:justify-center md:pb-16 md:pt-4">
          <QuoteComposer
            key={composer.key}
            initialQuote={composer.quote}
            onGenerated={onGenerated}
            onNew={() => open(null)}
          />
        </main>
      </div>

      {drawerUsed && (
        <HistoryDrawer open={drawerOpen} onOpenChange={setDrawerOpen} title={<Logo />}>
          {list}
        </HistoryDrawer>
      )}
    </div>
  )
}

function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
      <span className="flex size-6 items-center justify-center rounded-md bg-emerald-700 text-[13px] font-bold text-white">B</span>
      Bidix
    </Link>
  )
}
