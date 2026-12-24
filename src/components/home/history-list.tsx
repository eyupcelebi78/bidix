'use client'

import Link from 'next/link'
import { SquarePen, X } from 'lucide-react'
import type { DemoHistoryQuote } from '@/lib/demo-history-types'
import { cn } from '@/lib/utils'

const dayKey = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' })

function groupLabel(iso: string, now: Date) {
  const key = dayKey(new Date(iso))
  if (key === dayKey(now)) return 'Bugün'
  if (key === dayKey(new Date(now.getTime() - 86_400_000))) return 'Dün'
  return 'Daha önce'
}

export function quoteTitle(q: DemoHistoryQuote) {
  return q.customer_name || q.company_name || q.items[0]?.name || 'Adsız teklif'
}

const money = (n: number) =>
  n.toLocaleString('tr-TR', { minimumFractionDigits: 0, maximumFractionDigits: 2 })

interface Props {
  quotes: DemoHistoryQuote[]
  activeId: string | null
  onSelect: (q: DemoHistoryQuote) => void
  onDelete: (q: DemoHistoryQuote) => void
  onNew: () => void
}

/** Ziyaretçinin son 2 gündeki teklifleri — ChatGPT'deki sohbet geçmişi gibi. */
export function HistoryList({ quotes, activeId, onSelect, onDelete, onNew }: Props) {
  const now = new Date()
  const groups: { label: string; items: DemoHistoryQuote[] }[] = []
  for (const q of quotes) {
    const label = groupLabel(q.created_at, now)
    const g = groups.find((x) => x.label === label)
    if (g) g.items.push(q)
    else groups.push({ label, items: [q] })
  }

  return (
    <div className="flex h-full flex-col">
      <div className="p-3">
        <button
          type="button"
          onClick={onNew}
          className="flex h-10 w-full items-center gap-2.5 rounded-lg px-3 text-sm font-medium transition-colors hover:bg-muted"
        >
          <SquarePen className="size-4" /> Yeni teklif
        </button>
      </div>

      <nav aria-label="Geçmiş teklifler" className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
        {groups.map((g) => (
          <div key={g.label} className="mb-4">
            <div className="px-3 pb-1.5 pt-2 text-xs font-medium text-muted-foreground">{g.label}</div>
            <ul className="space-y-0.5">
              {g.items.map((q) => {
                const active = q.id === activeId
                return (
                  <li key={q.id} className="group/item relative">
                    <button
                      type="button"
                      onClick={() => onSelect(q)}
                      aria-current={active ? 'true' : undefined}
                      className={cn(
                        'flex w-full flex-col items-start rounded-lg px-3 py-2 pr-9 text-left transition-colors',
                        active ? 'bg-muted' : 'hover:bg-muted/60',
                      )}
                    >
                      <span className="w-full truncate text-sm">{quoteTitle(q)}</span>
                      <span className="text-xs tabular-nums text-muted-foreground">
                        ₺{money(q.grand_total)} ·{' '}
                        {new Date(q.created_at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(q)}
                      aria-label={`${quoteTitle(q)} teklifini listeden kaldır`}
                      className="absolute right-1.5 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground opacity-0 transition-opacity hover:bg-background hover:text-foreground focus-visible:opacity-100 group-hover/item:opacity-100 [@media(hover:none)]:opacity-100"
                    >
                      <X className="size-3.5" />
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t p-4 text-xs leading-relaxed text-muted-foreground">
        Teklifler bu tarayıcıda 2 gün saklanır.{' '}
        <Link data-track="cta_register" href="/register" className="font-medium text-foreground underline-offset-4 hover:underline">
          Kalıcı saklamak için hesap oluştur
        </Link>
      </div>
    </div>
  )
}
