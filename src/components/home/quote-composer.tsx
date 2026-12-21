'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import { ArrowRight, Download, Eye, Loader2, Plus, X } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useDemoLimit } from '@/lib/use-demo-limit'
import { DEMO_SCENARIOS, type DemoScenario } from '@/lib/demo-scenarios'
import { formatTrNumber, parseTrNumber } from '@/lib/money-tr'
import { cn } from '@/lib/utils'
import type { DemoHistoryOffer, DemoHistoryQuote } from '@/lib/demo-history-types'

// ─── Tipler ────────────────────────────────────────────────────────────────

interface Row {
  id: string
  name: string
  qty: string
  price: string
  vat: number
}

type GeneratedOffer = DemoHistoryOffer

type Design = 'modern' | 'classic'
type Phase = 'edit' | 'loading' | 'done'

// Demo API'nin kabul ettiği (ücretsiz) şablonlar. İkinci şablon her zaman
// API tarafında ×1,10 fiyatla üretilir.
const DESIGNS: { id: Design; label: string }[] = [
  { id: 'modern', label: 'Modern' },
  { id: 'classic', label: 'Klasik' },
]
const DESIGN_LABEL: Record<string, string> = { modern: 'Modern', classic: 'Klasik' }
const VAT_OPTIONS = [20, 10, 1, 0]
const DRAFT_KEY = 'bidix_demo_draft_v1'
const MAX_STAMP_BYTES = 2 * 1024 * 1024

let rowSeq = 0
const newRow = (partial: Partial<Row> = {}): Row => ({
  id: `r${Date.now().toString(36)}${(rowSeq++).toString(36)}`,
  name: '',
  qty: '1',
  price: '',
  vat: 20,
  ...partial,
})

const money = (n: number) =>
  n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** "1 gün 4 saat sonra silinecek" */
function timeLeft(expiresAt: string) {
  const ms = new Date(expiresAt).getTime() - Date.now()
  if (ms <= 0) return 'süresi doldu'
  const h = Math.floor(ms / 3_600_000)
  const d = Math.floor(h / 24)
  const rest = h % 24
  const parts = [d > 0 ? `${d} gün` : '', rest > 0 ? `${rest} saat` : '']
  return `${parts.filter(Boolean).join(' ') || '1 saatten az'} sonra silinecek`
}

const isBlank = (r: Row) => !r.name.trim() && !r.price.trim()

function lineOf(r: Row) {
  const qty = parseTrNumber(r.qty)
  const price = parseTrNumber(r.price)
  const sub = (Number.isFinite(qty) ? qty : 0) * (Number.isFinite(price) ? price : 0)
  return { qty, price, sub, vat: sub * (r.vat / 100) }
}

// ─── Bileşen ───────────────────────────────────────────────────────────────

interface ComposerProps {
  /** Geçmişten açılan teklif: kâğıt bu teklifin sonuç ekranıyla açılır. */
  initialQuote?: DemoHistoryQuote | null
  /** Teklif üretilip geçmişe kaydedildiğinde */
  onGenerated?: (quote: DemoHistoryQuote) => void
  /** "Yeni teklif" — üst bileşen kâğıdı sıfırdan kurar */
  onNew?: () => void
}

const rowsFromQuote = (q: DemoHistoryQuote) =>
  q.items.map((it, i) =>
    newRow({
      id: `h${i}`,
      name: it.name,
      qty: formatTrNumber(it.quantity),
      price: formatTrNumber(it.unitPrice),
      vat: it.vatRate,
    }),
  )

export function QuoteComposer({ initialQuote = null, onGenerated, onNew }: ComposerProps) {
  const limit = useDemoLimit()
  // Geçmişten açılan teklifte yerel taslak okunmaz/yazılmaz
  const fromHistory = initialQuote !== null

  const [rows, setRows] = useState<Row[]>(() => (initialQuote ? rowsFromQuote(initialQuote) : [newRow({ id: 'r0' })]))
  const [customer, setCustomer] = useState(initialQuote?.customer_name ?? '')
  const [company, setCompany] = useState(initialQuote?.company_name ?? '')
  const [showCompany, setShowCompany] = useState(Boolean(initialQuote?.company_name))
  const [stamp, setStamp] = useState<string | null>(null)
  const [design, setDesign] = useState<Design>('modern')
  const [withAlt, setWithAlt] = useState(true)

  const [phase, setPhase] = useState<Phase>(initialQuote ? 'done' : 'edit')
  const [offers, setOffers] = useState<GeneratedOffer[]>(initialQuote?.offers ?? [])
  const [errors, setErrors] = useState<Set<string>>(new Set())
  const [preview, setPreview] = useState<GeneratedOffer | null>(null)
  const [previewOpen, setPreviewOpen] = useState(false)

  const nameRefs = useRef(new Map<string, HTMLInputElement>())
  const [focusId, setFocusId] = useState<string | null>(null)
  const stampInput = useRef<HTMLInputElement>(null)
  const draftLoaded = useRef(false)

  // ── Taslağı sakla / geri yükle (kayıt sayfasına gidip dönen kaybetmesin) ──
  useEffect(() => {
    if (fromHistory) return
    try {
      const raw = localStorage.getItem(DRAFT_KEY)
      if (raw) {
        const d = JSON.parse(raw) as { rows?: Row[]; customer?: string; company?: string }
        if (Array.isArray(d.rows) && d.rows.length > 0) {
          setRows(d.rows.map((r) => newRow({ name: r.name, qty: r.qty, price: r.price, vat: r.vat })))
        }
        if (d.customer) setCustomer(d.customer)
        if (d.company) {
          setCompany(d.company)
          setShowCompany(true)
        }
      }
    } catch {
      /* bozuk taslak: yok say */
    }
    draftLoaded.current = true
  }, [fromHistory])

  useEffect(() => {
    if (!draftLoaded.current || fromHistory) return
    const empty = rows.every(isBlank) && !customer && !company
    try {
      if (empty) localStorage.removeItem(DRAFT_KEY)
      else localStorage.setItem(DRAFT_KEY, JSON.stringify({ rows, customer, company }))
    } catch {
      /* depolama dolu / kapalı */
    }
  }, [rows, customer, company, fromHistory])

  // İlk açılışta (yalnızca fare/klavye cihazlarda) ilk alana odaklan;
  // mobilde klavyeyi kendiliğinden açmak rahatsız eder.
  useEffect(() => {
    if (!fromHistory && window.matchMedia('(pointer: fine)').matches) {
      nameRefs.current.values().next().value?.focus()
    }
  }, [fromHistory])

  useEffect(() => {
    if (!focusId) return
    nameRefs.current.get(focusId)?.focus()
    setFocusId(null)
  }, [focusId])

  // ── Hesaplar ──
  const totals = useMemo(() => {
    let sub = 0
    let vat = 0
    for (const r of rows) {
      const l = lineOf(r)
      sub += l.sub
      vat += l.vat
    }
    return { sub, vat, grand: sub + vat }
  }, [rows])

  // ── Satır işlemleri ──
  const clearError = (key: string) =>
    setErrors((prev) => {
      if (!prev.has(key)) return prev
      const next = new Set(prev)
      next.delete(key)
      return next
    })

  const update = (id: string, field: 'name' | 'qty' | 'price' | 'vat', value: string | number) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)))
    clearError(`${id}:${field}`)
  }

  const addRow = () => {
    const r = newRow()
    setRows((prev) => [...prev, r])
    setFocusId(r.id)
  }

  const removeRow = (id: string) =>
    setRows((prev) => (prev.length > 1 ? prev.filter((r) => r.id !== id) : [newRow()]))

  const tidyNumber = (id: string, field: 'qty' | 'price', raw: string) => {
    const n = parseTrNumber(raw)
    if (raw.trim() && Number.isFinite(n)) update(id, field, formatTrNumber(n))
  }

  // Enter: sonraki satıra geç (sonuncudaysa yeni satır aç)
  const onRowKey = (e: React.KeyboardEvent, index: number) => {
    if (e.key !== 'Enter' || e.metaKey || e.ctrlKey || e.nativeEvent.isComposing) return
    e.preventDefault()
    const next = rows[index + 1]
    if (next) setFocusId(next.id)
    else if (!isBlank(rows[index])) addRow()
  }

  const applyScenario = (s: DemoScenario) => {
    const snapshot = { rows, customer }
    setRows(
      s.items.map((it) =>
        newRow({
          name: it.name,
          qty: formatTrNumber(it.quantity),
          price: formatTrNumber(it.unitPrice),
          vat: it.vatRate,
        }),
      ),
    )
    setCustomer(s.customer)
    setErrors(new Set())
    const touched = !snapshot.rows.every(isBlank) || snapshot.customer
    toast(`“${s.label}” örneği yüklendi — fiyatları dilediğin gibi değiştir.`, {
      action: touched
        ? {
            label: 'Geri al',
            onClick: () => {
              setRows(snapshot.rows)
              setCustomer(snapshot.customer)
            },
          }
        : undefined,
    })
  }

  const onStamp = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(file.type.toLowerCase())) {
      toast.error('Kaşe için PNG, JPG, GIF veya WEBP yükleyin.')
      return
    }
    if (file.size > MAX_STAMP_BYTES) {
      toast.error('Kaşe görseli en fazla 2 MB olabilir.')
      return
    }
    const reader = new FileReader()
    reader.onloadend = () => setStamp(reader.result as string)
    reader.readAsDataURL(file)
  }

  // ── Oluştur ──
  const generate = useCallback(async () => {
    if (phase === 'loading' || !limit.canUse) return

    const filled = rows.filter((r) => !isBlank(r))
    const bad = new Set<string>()
    if (filled.length === 0) bad.add(`${rows[0].id}:name`)
    for (const r of filled) {
      const l = lineOf(r)
      if (!r.name.trim()) bad.add(`${r.id}:name`)
      if (!(l.qty > 0)) bad.add(`${r.id}:qty`)
      if (!(l.price > 0)) bad.add(`${r.id}:price`)
    }
    if (bad.size > 0) {
      setErrors(bad)
      document.querySelector<HTMLElement>(`[data-cell="${[...bad][0]}"]`)?.focus()
      toast.error(
        filled.length === 0
          ? 'Önce teklif edeceğin ürün ya da hizmeti yaz.'
          : 'İşaretli alanları tamamla: ad, adet ve birim fiyat gerekli.',
      )
      return
    }

    setPhase('loading')
    try {
      const other: Design = design === 'modern' ? 'classic' : 'modern'
      const res = await fetch('/api/demo/generate-offers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName: company.trim() || undefined,
          customerName: customer.trim() || undefined,
          stampImageBase64: stamp,
          selectedTemplates: withAlt ? [design, other] : [design],
          items: filled.map((r) => {
            const l = lineOf(r)
            return { name: r.name.trim(), quantity: l.qty, unitPrice: l.price, vatRate: r.vat }
          }),
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Teklif oluşturulamadı')
      setOffers(data.offers)
      limit.increment()
      if (data.quote) {
        // Geçmişe kaydedildi: yerel taslağa gerek kalmadı
        draftLoaded.current = false
        localStorage.removeItem(DRAFT_KEY)
        onGenerated?.(data.quote)
      }
      setPhase('done')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (e) {
      setPhase('edit')
      toast.error(e instanceof Error ? e.message : 'Bir hata oluştu, tekrar dene.')
    }
  }, [phase, limit, rows, design, withAlt, company, customer, stamp, onGenerated])

  // Ctrl/⌘ + Enter: odak nerede olursa olsun teklifi oluştur
  useEffect(() => {
    if (phase !== 'edit') return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        generate()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase, generate])

  const startNew = () => {
    try {
      localStorage.removeItem(DRAFT_KEY)
    } catch {
      /* yok say */
    }
    if (onNew) return onNew()
    setRows([newRow()])
    setCustomer('')
    setOffers([])
    setErrors(new Set())
    setPhase('edit')
    setTimeout(() => nameRefs.current.values().next().value?.focus(), 50)
  }

  const today = new Date().toLocaleDateString('tr-TR')
  const busy = phase === 'loading'
  const outOfFree = limit.ready && !limit.canUse

  // ── Sonuç görünümü ──
  if (phase === 'done') {
    return (
      <section className="mx-auto w-full max-w-2xl animate-in fade-in slide-in-from-bottom-2 duration-300 motion-reduce:animate-none">
        <h1 className="text-center text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          {initialQuote ? customer.trim() || 'Teklif' : 'Teklifin hazır.'}
        </h1>
        <p className="mt-3 text-center text-muted-foreground" suppressHydrationWarning>
          {initialQuote ? (
            <>
              {new Date(initialQuote.created_at).toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' })}{' '}
              · {timeLeft(initialQuote.expires_at)}
            </>
          ) : (
            <>
              {customer.trim() ? `${customer.trim()} için ` : ''}
              {offers.length > 1 ? `${offers.length} versiyon oluşturuldu. ` : ''}
              İndir ya da önizle.
            </>
          )}
        </p>

        <ul className="mt-8 divide-y overflow-hidden rounded-2xl border bg-card shadow-sm">
          {offers.map((o) => {
            const file = `teklif-${o.offerNo}-${o.template}.pdf`
            return (
              <li key={o.offerNo} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="font-medium">{DESIGN_LABEL[o.template] ?? o.template}</span>
                    <span className="text-muted-foreground">·</span>
                    <span className="text-muted-foreground">
                      {o.multiplier > 1 ? `+%${Math.round((o.multiplier - 1) * 100)} alternatif fiyat` : 'Standart fiyat'}
                    </span>
                  </div>
                  <div className="mt-1 text-2xl font-semibold tabular-nums tracking-tight">
                    ₺{money(o.totals.grand_total)}
                  </div>
                  <div className="text-xs text-muted-foreground tabular-nums">
                    Ara toplam ₺{money(o.totals.subtotal)} · KDV ₺{money(o.totals.vat_total)}
                  </div>
                </div>
                <div className="flex gap-2">
                  {/* Masaüstünde pencere içinde, mobilde yeni sekmede önizle */}
                  <button
                    type="button"
                    onClick={() => {
                      setPreview(o)
                      setPreviewOpen(true)
                    }}
                    className="hidden h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors hover:bg-muted md:inline-flex"
                  >
                    <Eye className="size-4" /> Önizle
                  </button>
                  <a
                    href={o.previewUrl}
                    target="_blank"
                    rel="noopener"
                    className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors hover:bg-muted md:hidden"
                  >
                    <Eye className="size-4" /> Önizle
                  </a>
                  <a
                    href={`${o.pdfUrl}?download=${encodeURIComponent(file)}`}
                    className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-full bg-foreground px-4 text-sm font-medium text-background transition-opacity hover:opacity-90 sm:flex-none"
                  >
                    <Download className="size-4" /> PDF indir
                  </a>
                </div>
              </li>
            )
          })}
        </ul>

        <div className="mt-4 flex justify-center gap-1 text-sm">
          <button type="button" onClick={() => setPhase('edit')} className="rounded-full px-3 py-1.5 text-muted-foreground hover:bg-muted hover:text-foreground">
            Düzenle
          </button>
          <button type="button" onClick={startNew} className="rounded-full px-3 py-1.5 text-muted-foreground hover:bg-muted hover:text-foreground">
            Yeni teklif
          </button>
        </div>

        <div className="mt-10 rounded-2xl border border-dashed p-5 sm:p-6">
          <p className="text-sm leading-relaxed text-muted-foreground">
            <span className="font-medium text-foreground">Bu teklif bu tarayıcıda 2 gün saklanır, sonra silinir.</span>{' '}
            Ücretsiz hesapla tekliflerin kalıcı olarak saklanır; müşterine bağlantı ya da e-posta ile
            gönderebilir, ürün ve müşteri listeni tutabilirsin.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            <Link
              href="/register"
              className="inline-flex h-10 items-center gap-2 rounded-full bg-emerald-600 px-5 text-sm font-medium text-white transition-colors hover:bg-emerald-700"
            >
              Ücretsiz hesap oluştur <ArrowRight className="size-4" />
            </Link>
            <span className="text-xs text-muted-foreground">
              {limit.canUse ? `${limit.remaining} ücretsiz deneme hakkın kaldı` : 'Ücretsiz deneme hakların doldu'}
            </span>
          </div>
        </div>

        <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
          <DialogContent className="flex max-h-[92vh] max-w-[calc(100%-2rem)] flex-col sm:max-w-4xl gap-0 overflow-hidden p-0">
            <DialogHeader className="shrink-0 border-b px-4 py-3">
              <DialogTitle className="text-sm font-medium">
                {preview && `${DESIGN_LABEL[preview.template] ?? preview.template} · ₺${money(preview.totals.grand_total)}`}
              </DialogTitle>
            </DialogHeader>
            {preview && <iframe src={`${preview.previewUrl}#view=FitH`} className="h-[78vh] w-full bg-muted" title="Teklif önizleme" />}
          </DialogContent>
        </Dialog>
      </section>
    )
  }

  // ── Düzenleme görünümü ──
  return (
    <section className="mx-auto w-full max-w-3xl">
      <h1 className="text-center text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
        Fiyat teklifini saniyeler içinde hazırla
      </h1>
      <p className="mt-3 text-center text-muted-foreground text-pretty">
        Bugün kime teklif hazırlıyorsun? Kalemleri yaz, PDF teklifin hazır. Kayıt gerekmez, tamamen ücretsiz.
      </p>

      {/* Teklif kâğıdı */}
      <div
        className={cn(
          'mt-8 rounded-2xl border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04),0_8px_24px_-12px_rgb(0_0_0/0.12)] transition-opacity',
          busy && 'pointer-events-none opacity-60',
        )}
      >
        {/* Başlık şeridi */}
        <div className="flex items-center justify-between border-b px-4 py-2.5 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground sm:px-6">
          <span>Teklif</span>
          <span suppressHydrationWarning>{today}</span>
        </div>

        <div className="space-y-1 px-4 pt-4 sm:px-6">
          <label className="flex items-baseline gap-3">
            <span className="w-14 shrink-0 text-sm text-muted-foreground">Kime</span>
            <input
              value={customer}
              onChange={(e) => setCustomer(e.target.value)}
              placeholder="Müşteri adı (isteğe bağlı)"
              className="min-w-0 flex-1 border-b border-transparent bg-transparent py-1.5 text-[15px] outline-none transition-colors placeholder:text-muted-foreground/60 hover:border-border focus:border-foreground/40"
            />
          </label>
          {showCompany && (
            <label className="flex items-baseline gap-3 animate-in fade-in duration-200 motion-reduce:animate-none">
              <span className="w-14 shrink-0 text-sm text-muted-foreground">Kimden</span>
              <input
                autoFocus={!company}
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Firma adın — PDF'in başlığında görünür"
                className="min-w-0 flex-1 border-b border-transparent bg-transparent py-1.5 text-[15px] outline-none transition-colors placeholder:text-muted-foreground/60 hover:border-border focus:border-foreground/40"
              />
            </label>
          )}
        </div>

        {/* Kalemler */}
        <div className="px-4 pt-5 sm:px-6">
          <div className="hidden grid-cols-[1fr_72px_112px_76px_104px_28px] gap-2 pb-2 text-[11px] uppercase tracking-wide text-muted-foreground md:grid">
            <span>Ürün / hizmet</span>
            <span className="text-right">Adet</span>
            <span className="text-right">Birim fiyat</span>
            <span className="text-right">KDV</span>
            <span className="text-right">Tutar</span>
            <span />
          </div>

          <ul className="divide-y border-y md:border-b-0">
            {rows.map((r, i) => {
              const l = lineOf(r)
              const err = (f: string) => errors.has(`${r.id}:${f}`)
              const cell =
                'h-10 w-full rounded-lg border bg-transparent px-3 text-[15px] outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground/60 focus:border-foreground/30 focus:ring-3 focus:ring-foreground/5'
              return (
                <li
                  key={r.id}
                  className="group grid grid-cols-[1fr_1.15fr_0.95fr_auto] gap-2 py-3 animate-in fade-in slide-in-from-top-1 duration-200 motion-reduce:animate-none md:grid-cols-[1fr_72px_112px_76px_104px_28px] md:items-center md:py-2"
                >
                  <input
                    ref={(el) => {
                      if (el) nameRefs.current.set(r.id, el)
                      else nameRefs.current.delete(r.id)
                    }}
                    value={r.name}
                    onChange={(e) => update(r.id, 'name', e.target.value)}
                    onKeyDown={(e) => onRowKey(e, i)}
                    placeholder={i === 0 ? 'Örn. Kurumsal web sitesi tasarımı' : 'Ürün veya hizmet'}
                    aria-label="Ürün veya hizmet adı"
                    aria-invalid={err('name')}
                    data-cell={`${r.id}:name`}
                    className={cn(cell, 'col-span-4 md:col-span-1', err('name') && 'border-destructive')}
                  />
                  <label className="relative md:contents">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground md:hidden">Adet</span>
                    <input
                      value={r.qty}
                      inputMode="decimal"
                      onChange={(e) => update(r.id, 'qty', e.target.value)}
                      onBlur={(e) => tidyNumber(r.id, 'qty', e.target.value)}
                      onKeyDown={(e) => onRowKey(e, i)}
                      aria-label="Adet"
                      aria-invalid={err('qty')}
                      data-cell={`${r.id}:qty`}
                      className={cn(cell, 'pl-10 text-right tabular-nums md:pl-3', err('qty') && 'border-destructive')}
                    />
                  </label>
                  <label className="relative md:contents">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground md:hidden">₺</span>
                    <input
                      value={r.price}
                      inputMode="decimal"
                      onChange={(e) => update(r.id, 'price', e.target.value)}
                      onBlur={(e) => tidyNumber(r.id, 'price', e.target.value)}
                      onKeyDown={(e) => onRowKey(e, i)}
                      placeholder="0"
                      aria-label="Birim fiyat (₺)"
                      aria-invalid={err('price')}
                      data-cell={`${r.id}:price`}
                      className={cn(cell, 'pl-6 pr-2.5 text-right tabular-nums md:pl-3 md:pr-3', err('price') && 'border-destructive')}
                    />
                  </label>
                  <label className="relative md:contents">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground md:hidden">KDV</span>
                    <select
                      value={r.vat}
                      onChange={(e) => update(r.id, 'vat', Number(e.target.value))}
                      aria-label="KDV oranı"
                      className={cn(cell, 'appearance-none pl-9 pr-2.5 text-right tabular-nums md:pl-3 md:pr-3')}
                    >
                      {VAT_OPTIONS.map((v) => (
                        <option key={v} value={v}>
                          %{v}
                        </option>
                      ))}
                    </select>
                  </label>
                  <span className="hidden text-right text-sm tabular-nums text-muted-foreground md:block">
                    {l.sub > 0 ? money(l.sub) : '—'}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeRow(r.id)}
                    aria-label="Satırı sil"
                    className="flex size-10 items-center justify-center rounded-lg text-muted-foreground/60 transition-colors hover:bg-muted hover:text-foreground md:size-7 md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
                  >
                    <X className="size-4" />
                  </button>
                </li>
              )
            })}
          </ul>

          <button
            type="button"
            onClick={addRow}
            className="mt-2 inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Plus className="size-4" /> Kalem ekle
            <span className="ml-1 hidden text-xs text-muted-foreground/60 md:inline">veya Enter</span>
          </button>
        </div>

        {/* İsteğe bağlı ayrıntılar: ihtiyaç olunca açılır */}
        <div className="flex flex-wrap items-center gap-2 px-4 pt-4 sm:px-6">
          {!showCompany && (
            <button type="button" onClick={() => setShowCompany(true)} className="chip">
              <Plus className="size-3.5" /> Firma adın
            </button>
          )}
          {stamp ? (
            <span className="chip gap-2 pr-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={stamp} alt="" className="size-5 rounded object-contain" />
              Kaşe eklendi
              <button type="button" onClick={() => setStamp(null)} aria-label="Kaşeyi kaldır" className="rounded-full p-1 hover:bg-muted">
                <X className="size-3" />
              </button>
            </span>
          ) : (
            <button type="button" onClick={() => stampInput.current?.click()} className="chip">
              <Plus className="size-3.5" /> Kaşe / imza
            </button>
          )}
          <input ref={stampInput} type="file" accept="image/png,image/jpeg,image/gif,image/webp" className="hidden" onChange={onStamp} />
        </div>

        {/* Alt bant: tasarım, toplam, oluştur — mobilde ekranın altına yapışır */}
        <div className="sticky bottom-0 mt-5 rounded-b-2xl border-t bg-card/95 px-4 py-4 backdrop-blur supports-[backdrop-filter]:bg-card/85 sm:px-6 md:static md:bg-card">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
              <div role="radiogroup" aria-label="Tasarım" className="inline-flex rounded-full border p-0.5">
                {DESIGNS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    role="radio"
                    aria-checked={design === d.id}
                    onClick={() => setDesign(d.id)}
                    className={cn(
                      'h-8 rounded-full px-3.5 text-sm transition-colors',
                      design === d.id ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
              <label className="inline-flex cursor-pointer select-none items-center gap-2 text-muted-foreground hover:text-foreground">
                <input
                  type="checkbox"
                  checked={withAlt}
                  onChange={(e) => setWithAlt(e.target.checked)}
                  className="size-4 accent-emerald-600"
                />
                +%10 alternatif versiyon
              </label>
            </div>

            <div className="flex items-center justify-between gap-5 md:justify-end">
              <div className="text-right">
                <div className="text-[11px] uppercase tracking-wide text-muted-foreground">KDV dahil</div>
                <div className="text-xl font-semibold tabular-nums tracking-tight">₺{money(totals.grand)}</div>
              </div>
              {outOfFree ? (
                <Link
                  href="/register"
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-emerald-600 px-5 text-sm font-medium text-white transition-colors hover:bg-emerald-700"
                >
                  Hesapla devam et <ArrowRight className="size-4" />
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={generate}
                  disabled={busy}
                  className="group inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-medium text-background transition-[opacity,transform] hover:opacity-90 active:scale-[0.98] disabled:opacity-70"
                >
                  {busy ? (
                    <>
                      <Loader2 className="size-4 animate-spin" /> Hazırlanıyor…
                    </>
                  ) : (
                    <>
                      Teklifi oluştur
                      <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transform-none" />
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Durum satırı */}
      <p className="mt-3 text-center text-xs text-muted-foreground" aria-live="polite">
        {!limit.ready
          ? ' '
          : outOfFree
            ? `${limit.limit} ücretsiz denemeni kullandın. Ücretsiz hesapla sınırsız teklif hazırlayabilirsin.`
            : `${limit.remaining} ücretsiz deneme hakkın var · Taslağın bu tarayıcıda saklanır`}
        <span className="hidden md:inline">{limit.ready && !outOfFree ? ' · Ctrl + Enter ile oluştur' : ''}</span>
      </p>

      {/* Hızlı başla */}
      <div className="mt-8">
        <p className="mb-3 text-center text-xs uppercase tracking-[0.14em] text-muted-foreground">Bir örnekle başla</p>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-0">
          {DEMO_SCENARIOS.map((s) => (
            <button key={s.id} type="button" onClick={() => applyScenario(s)} className="chip shrink-0">
              {s.label}
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
