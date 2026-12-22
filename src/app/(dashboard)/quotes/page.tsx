'use client'

import { useEffect, useState, useCallback, useMemo } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { FileText, Loader2, ExternalLink, Trash2, FilePlus, ChevronDown, Truck, Pencil, Search, X } from 'lucide-react'
import Link from 'next/link'
import { QuoteShareButtons } from '@/components/quote-share-buttons'
import { QuoteStatus, STATUS_LABEL } from '@/lib/quote-share'
import { groupQuoteRounds, lowestQuotesOf, QuoteProductItem } from '@/lib/quote-batches'
import { cn } from '@/lib/utils'

interface CompanyInfo {
  id: string
  title: string
  multiplier: number
}

interface CustomerInfo {
  id: string
  name: string
  tax_no: string
  phone: string | null
  email: string | null
}

interface Quote {
  id: string
  quote_no: string | null
  share_token: string
  status: QuoteStatus
  customer_id: string | null
  customer_name: string | null
  customer_company: string | null
  subtotal: number
  vat_total: number
  grand_total: number
  pdf_url: string | null
  created_at: string
  dispatched_at: string | null
  company: CompanyInfo | CompanyInfo[] | null
  customer: CustomerInfo | CustomerInfo[] | null
  quote_items?: QuoteProductItem[] | null
}

/** Bir müşteriye aynı anda (firma başına bir) verilen teklifler */
type Round = {
  key: string
  createdAt: string
  quotes: Quote[] // tutara göre artan
  lowestIds: Set<string>
  products: string[]
}

type CustomerGroup = {
  key: string
  customer: CustomerInfo | null
  label: string
  taxNo: string | null
  quoteCount: number
  rounds: Round[]
}

type Filter = 'all' | 'open' | 'viewed' | 'accepted' | 'dispatched'

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'Tümü' },
  { id: 'open', label: 'Gönderilmedi' },
  { id: 'viewed', label: 'Görüldü' },
  { id: 'accepted', label: 'Kabul edildi' },
  { id: 'dispatched', label: 'Sevk edildi' },
]

const STATUS_STYLE: Record<QuoteStatus, string> = {
  draft: 'bg-muted text-foreground',
  sent: 'bg-sky-500/15 text-sky-700 dark:text-sky-400',
  viewed: 'bg-amber-500/15 text-amber-700 dark:text-amber-400',
  accepted: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
  rejected: 'bg-red-500/15 text-red-600 dark:text-red-400',
}

// Bir turun "ilerleme" durumu: en ileri giden teklifinki
const STATUS_RANK: Record<QuoteStatus, number> = { draft: 0, sent: 1, viewed: 2, rejected: 3, accepted: 4 }

const one = <T,>(v: T | T[] | null): T | null => (Array.isArray(v) ? v[0] || null : v)

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', minimumFractionDigits: 2 }).format(amount)

const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

const formatDay = (iso: string) => new Date(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })

/** Teklif geçerliliği: oluşturulduktan sonra 7 gün */
const daysLeft = (createdAt: string) =>
  Math.max(0, Math.ceil((new Date(createdAt).getTime() + 7 * 86_400_000 - Date.now()) / 86_400_000))

function productSummary(names: string[]) {
  if (names.length === 0) return 'Ürün yok'
  if (names.length <= 2) return names.join(', ')
  return `${names.slice(0, 2).join(', ')} +${names.length - 2}`
}

function roundStatus(round: Round): QuoteStatus {
  return round.quotes.reduce<QuoteStatus>(
    (best, q) => (STATUS_RANK[q.status] > STATUS_RANK[best] ? q.status : best),
    'draft',
  )
}

function matchesFilter(round: Round, filter: Filter) {
  if (filter === 'all') return true
  if (filter === 'dispatched') return round.quotes.some((q) => q.dispatched_at)
  const s = roundStatus(round)
  if (filter === 'open') return s === 'draft'
  if (filter === 'viewed') return s === 'viewed'
  return s === 'accepted'
}

export default function QuotesPage() {
  const [quotes, setQuotes] = useState<Quote[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [olderOpen, setOlderOpen] = useState<Record<string, boolean>>({})
  const [expandedRound, setExpandedRound] = useState<Record<string, boolean>>({})
  const [selected, setSelected] = useState<Record<string, string>>({})

  const supabase = useMemo(() => createClient(), [])

  const fetchQuotes = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data, error } = await supabase
      .from('quotes')
      .select(`
        id,
        quote_no,
        share_token,
        status,
        customer_id,
        customer_name,
        customer_company,
        subtotal,
        vat_total,
        grand_total,
        pdf_url,
        created_at,
        dispatched_at,
        company:companies(id, title, multiplier),
        customer:customers(id, name, tax_no, phone, email),
        quote_items(product_id, product_name, quantity)
      `)
      .order('created_at', { ascending: false })
      .limit(300)

    if (error) {
      toast.error('Teklifler yüklenemedi')
      console.error(error)
      return
    }

    setQuotes(data || [])
    setLoading(false)
  }, [supabase])

  useEffect(() => {
    // Veri isteği asenkron; state yalnızca yanıt geldiğinde güncellenir
    void Promise.resolve().then(fetchQuotes)
  }, [fetchQuotes])

  const handleDelete = async (quote: Quote) => {
    const company = one(quote.company)
    if (!confirm(`${company?.title || 'Bu firma'} teklifi (${formatCurrency(quote.grand_total)}) silinsin mi?`)) return

    await supabase.from('quote_items').delete().eq('quote_id', quote.id)
    const { error } = await supabase.from('quotes').delete().eq('id', quote.id)

    if (error) {
      toast.error('Teklif silinemedi')
      return
    }
    toast.success('Teklif silindi')
    fetchQuotes()
  }

  const handleDispatch = async (quote: Quote) => {
    if (quote.dispatched_at) return
    if (!confirm(`Bu teklif (${formatCurrency(Number(quote.grand_total) || 0)}) sevk ve fatura kesildi olarak işaretlensin mi?`)) {
      return
    }
    const { error } = await supabase
      .from('quotes')
      .update({ dispatched_at: new Date().toISOString() })
      .eq('id', quote.id)
    if (error) {
      toast.error('Sevk kaydedilemedi')
      return
    }
    toast.success('Teklif sevk edildi — ekstreye düştü')
    fetchQuotes()
  }

  const handleCancelDispatch = async (quote: Quote) => {
    if (!quote.dispatched_at) return
    if (!confirm('Sevk iptal edilsin mi? Teklif ekstrenden de kalkar.')) return
    const { error } = await supabase
      .from('quotes')
      .update({ dispatched_at: null, paid_at: null })
      .eq('id', quote.id)
    if (error) {
      toast.error('Sevk iptal edilemedi')
      return
    }
    toast.success('Sevk iptal edildi — ekstrenden silindi')
    fetchQuotes()
  }

  // ── Müşteri → tur gruplaması ──
  const groups: CustomerGroup[] = useMemo(() => {
    const map = new Map<string, { customer: CustomerInfo | null; label: string; quotes: Quote[] }>()
    for (const q of quotes) {
      const customer = one(q.customer)
      const label = customer?.name || q.customer_company || q.customer_name || 'Müşteri belirtilmedi'
      const key = customer?.id || q.customer_id || `name:${label}`
      const g = map.get(key)
      if (g) g.quotes.push(q)
      else map.set(key, { customer, label, quotes: [q] })
    }

    return [...map.entries()]
      .map(([key, g]) => {
        const rounds: Round[] = groupQuoteRounds(g.quotes, (q) => one(q.company)?.id ?? null).map((list) => {
          const sorted = [...list].sort((a, b) => (Number(a.grand_total) || 0) - (Number(b.grand_total) || 0))
          const lowest = list.length > 1 ? lowestQuotesOf(list) : []
          const names = (list[0].quote_items || []).map((i) => i.product_name.trim()).filter(Boolean)
          const first = list.reduce((m, q) => (q.created_at < m.created_at ? q : m), list[0])
          return {
            key: `${key}::${first.id}`,
            createdAt: first.created_at,
            quotes: sorted,
            lowestIds: new Set(lowest.map((q) => q.id)),
            products: names,
          }
        })
        return {
          key,
          customer: g.customer,
          label: g.label,
          taxNo: g.customer?.tax_no ?? null,
          quoteCount: g.quotes.length,
          rounds,
        }
      })
      .sort((a, b) => b.rounds[0].createdAt.localeCompare(a.rounds[0].createdAt))
  }, [quotes])

  // ── Arama + filtre ──
  const visible = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('tr-TR')
    return groups
      .map((g) => {
        const nameHit =
          !q ||
          g.label.toLocaleLowerCase('tr-TR').includes(q) ||
          (g.taxNo ?? '').includes(q)
        const rounds = g.rounds.filter(
          (r) =>
            matchesFilter(r, filter) &&
            (nameHit ||
              r.quotes.some((x) => (x.quote_no ?? '').toLocaleLowerCase('tr-TR').includes(q)) ||
              r.products.some((p) => p.toLocaleLowerCase('tr-TR').includes(q))),
        )
        return { ...g, rounds }
      })
      .filter((g) => g.rounds.length > 0)
  }, [groups, query, filter])

  const roundCount = groups.reduce((n, g) => n + g.rounds.length, 0)

  // ── Tur kartı ──
  const renderRound = (round: Round) => {
    const fallback =
      round.quotes.find((q) => q.dispatched_at) ||
      round.quotes.find((q) => round.lowestIds.has(q.id)) ||
      round.quotes[0]
    const active = round.quotes.find((q) => q.id === selected[round.key]) || fallback
    const company = one(active.company)
    const customer = one(active.customer)
    const status = roundStatus(round)
    const left = daysLeft(round.createdAt)
    const multi = round.quotes.length > 1
    // Sevk yalnızca turun en düşük teklifine (önceki kural), tek teklifli turda o teklife
    const canDispatch = !multi || round.lowestIds.has(active.id)

    return (
      <div className="space-y-3 px-4 py-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <span className="font-medium text-foreground">{formatDateTime(round.createdAt)}</span>
          <span className="truncate text-muted-foreground" title={round.products.join(', ')}>
            {productSummary(round.products)}
          </span>
          <span className="ml-auto flex items-center gap-2">
            <Badge className={`font-normal ${STATUS_STYLE[status]}`}>{STATUS_LABEL[status] || status}</Badge>
            {round.quotes.some((q) => q.dispatched_at) && (
              <Badge className="bg-amber-500/15 font-normal text-amber-700 dark:text-amber-400">
                <Truck className="h-3 w-3" /> Sevk
              </Badge>
            )}
            <span className={cn('text-xs', left === 0 ? 'text-muted-foreground' : left <= 1 ? 'text-red-600 dark:text-red-400' : 'text-muted-foreground')}>
              {left === 0 ? 'Süresi doldu' : left === 1 ? 'Son gün' : `${left} gün geçerli`}
            </span>
          </span>
        </div>

        {/* Firmaların fiyat karşılaştırması: birini seç, işlemler ona uygulanır */}
        {multi ? (
          <div role="radiogroup" aria-label="Firma teklifleri" className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {round.quotes.map((q) => {
              const c = one(q.company)
              const isActive = q.id === active.id
              const isLowest = round.lowestIds.has(q.id)
              const extra = c && Number(c.multiplier) !== 1 ? `+%${Math.round((Number(c.multiplier) - 1) * 100)}` : null
              return (
                <button
                  key={q.id}
                  type="button"
                  role="radio"
                  aria-checked={isActive}
                  onClick={() => setSelected((s) => ({ ...s, [round.key]: q.id }))}
                  className={cn(
                    'rounded-lg border px-3 py-2 text-left transition-colors',
                    isActive
                      ? 'border-emerald-400/70 bg-emerald-500/10'
                      : 'border-border bg-muted/50 hover:border-border',
                  )}
                >
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <span className="truncate">{c?.title || 'Firma yok'}</span>
                    {extra && <span className="shrink-0 text-muted-foreground">{extra}</span>}
                    {q.dispatched_at && <Truck className="h-3 w-3 shrink-0 text-amber-700 dark:text-amber-400" />}
                  </div>
                  <div className="mt-0.5 flex items-baseline gap-2">
                    <span className={cn('tabular-nums font-semibold', isActive ? 'text-foreground' : 'text-foreground')}>
                      {formatCurrency(q.grand_total)}
                    </span>
                    {isLowest && <span className="text-[10px] font-medium uppercase tracking-wide text-emerald-700 dark:text-emerald-400">En düşük</span>}
                  </div>
                </button>
              )
            })}
          </div>
        ) : (
          <div className="flex items-baseline justify-between">
            <span className="text-sm text-muted-foreground">{company?.title || 'Firma yok'}</span>
            <span className="tabular-nums text-lg font-semibold text-foreground">{formatCurrency(active.grand_total)}</span>
          </div>
        )}

        {/* Seçili teklifin işlemleri — tek yerde */}
        <div className="flex flex-wrap items-center gap-1 border-t border-border pt-3">
          {multi && (
            <span className="mr-1 text-xs text-muted-foreground">
              <span className="text-foreground">{company?.title || 'Firma yok'}</span> · {active.quote_no || active.id.slice(0, 8).toUpperCase()}
            </span>
          )}
          <div className="ml-auto flex flex-wrap items-center gap-1">
            <QuoteShareButtons
              quote={{
                id: active.id,
                share_token: active.share_token,
                quote_no: active.quote_no,
                grand_total: active.grand_total,
                status: active.status,
                customer_name: active.customer_name,
                customer_company: active.customer_company,
              }}
              customer={customer}
              companyTitle={company?.title || null}
              onSent={fetchQuotes}
            />
            {active.pdf_url && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => window.open(active.pdf_url!, '_blank')}
                className="h-8 px-2 text-xs text-foreground hover:bg-muted hover:text-foreground"
              >
                <ExternalLink className="h-3.5 w-3.5" /> PDF
              </Button>
            )}
            <Link href={`/quotes/${active.id}/edit`}>
              <Button variant="ghost" size="sm" className="h-8 px-2 text-xs text-foreground hover:bg-muted hover:text-foreground">
                <Pencil className="h-3.5 w-3.5" /> Revize
              </Button>
            </Link>
            {canDispatch && !active.dispatched_at && (
              <Button
                type="button"
                size="sm"
                onClick={() => handleDispatch(active)}
                className="h-8 bg-amber-500 px-2.5 text-xs text-slate-950 hover:bg-amber-400"
              >
                <Truck className="h-3.5 w-3.5" /> Sevk
              </Button>
            )}
            {active.dispatched_at && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => handleCancelDispatch(active)}
                className="h-8 px-2 text-xs text-amber-700 dark:text-amber-400 hover:bg-amber-500/10"
              >
                Sevk iptal
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => handleDelete(active)}
              className="text-muted-foreground hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400"
              title="Bu firmanın teklifini sil"
              aria-label="Bu firmanın teklifini sil"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    )
  }

  // Eski tur: tek satır özet, tıklayınca karta açılır
  const renderRoundSummary = (round: Round) => {
    const status = roundStatus(round)
    const lowest = round.quotes[0]
    return (
      <button
        type="button"
        onClick={() => setExpandedRound((s) => ({ ...s, [round.key]: true }))}
        className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-muted"
      >
        <span className="w-16 shrink-0 text-muted-foreground">{formatDay(round.createdAt)}</span>
        <span className="min-w-0 flex-1 truncate text-muted-foreground">{productSummary(round.products)}</span>
        {round.quotes.some((q) => q.dispatched_at) && <Truck className="h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-400" />}
        <Badge className={`hidden font-normal sm:inline-flex ${STATUS_STYLE[status]}`}>{STATUS_LABEL[status] || status}</Badge>
        <span className="shrink-0 tabular-nums text-foreground">{formatCurrency(lowest.grand_total)}</span>
        <ChevronDown className="h-4 w-4 shrink-0 -rotate-90 text-muted-foreground" />
      </button>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Teklifler</h1>
          <p className="mt-1 text-muted-foreground">
            {quotes.length > 0
              ? `${groups.length} müşteri · ${roundCount} tur · ${quotes.length} teklif`
              : 'Müşterilerine verdiğin teklifler burada.'}
          </p>
        </div>
        <Link href="/quotes/new">
          <Button className="bg-emerald-700 text-white">
            <FilePlus className="mr-2 h-4 w-4" />
            Yeni Teklif
          </Button>
        </Link>
      </div>

      {quotes.length > 0 && (
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative md:w-80">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Müşteri, VKN, ürün veya teklif no"
              className="h-10 w-full rounded-lg border border-border bg-card pl-9 pr-9 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-border"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Aramayı temizle"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <div className="-mx-1 flex gap-1 overflow-x-auto px-1">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={cn(
                  'h-8 shrink-0 rounded-full px-3 text-sm transition-colors',
                  filter === f.id ? 'bg-foreground text-background' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : quotes.length === 0 ? (
        <Card className="border-border bg-card">
          <CardContent className="flex h-64 flex-col items-center justify-center text-center">
            <FileText className="mb-4 h-12 w-12 text-muted-foreground" />
            <p className="text-lg text-foreground">Henüz teklif oluşturulmamış</p>
            <p className="mb-4 text-sm text-muted-foreground">İlk teklifinizi oluşturmak için başlayın</p>
            <Link href="/quotes/new">
              <Button className="bg-emerald-700 text-white">
                <FilePlus className="mr-2 h-4 w-4" />
                Teklif Oluştur
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : visible.length === 0 ? (
        <p className="py-16 text-center text-muted-foreground">Aramana uyan teklif yok.</p>
      ) : (
        <div className="space-y-4">
          {visible.map((group) => {
            const [latest, ...older] = group.rounds
            const open = olderOpen[group.key] === true
            const meta = [
              group.taxNo ? `VKN ${group.taxNo}` : null,
              `${group.rounds.length} tur`,
            ]
              .filter(Boolean)
              .join(' · ')

            return (
              <Card key={group.key} className="gap-0 overflow-hidden border-border bg-card py-0">
                <div className="flex items-center gap-3 border-b border-border px-4 py-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-500/12 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                    {group.label.slice(0, 1).toLocaleUpperCase('tr-TR')}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-foreground">{group.label}</p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">{meta}</p>
                  </div>
                  <Link href={`/ekstre?musteri=${encodeURIComponent(group.key)}`} className="shrink-0">
                    <Button type="button" size="sm" variant="ghost" className="text-amber-700 dark:text-amber-400 hover:bg-amber-500/10 hover:text-amber-700 dark:hover:text-amber-400">
                      Ekstre
                    </Button>
                  </Link>
                </div>

                {renderRound(latest)}

                {older.length > 0 && (
                  <div className="border-t border-border">
                    {open && (
                      <div className="divide-y divide-border">
                        {older.map((round) => (
                          <div key={round.key}>
                            {expandedRound[round.key] ? (
                              <div className="bg-muted/50">
                                {renderRound(round)}
                                <button
                                  type="button"
                                  onClick={() => setExpandedRound((s) => ({ ...s, [round.key]: false }))}
                                  className="w-full pb-2 text-xs text-muted-foreground hover:text-foreground"
                                >
                                  Kapat
                                </button>
                              </div>
                            ) : (
                              renderRoundSummary(round)
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => setOlderOpen((s) => ({ ...s, [group.key]: !open }))}
                      className="flex w-full items-center justify-center gap-1 px-4 py-2.5 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', open && 'rotate-180')} />
                      {open ? 'Önceki turları gizle' : `Önceki ${older.length} tur`}
                    </button>
                  </div>
                )}
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
