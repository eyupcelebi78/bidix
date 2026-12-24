'use client'

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { Download, ImagePlus, Loader2, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { parseTrNumber } from '@/lib/money-tr'
import { track } from '@/components/site-tracker'
import {
  calcProforma,
  CURRENCIES,
  currencyLabel,
  formatAmount,
  formatQty,
  SAMPLE_DOC,
  type Currency,
  type DocKind,
  type Lang,
  type Party,
  type ProformaDoc,
} from '@/lib/proforma'
import { PROFESSIONS, professionByKey } from '@/lib/proforma/professions'

type Row = { id: number; name: string; qty: string; unit: string; price: string; discount: string; vat: string }
type State = Omit<ProformaDoc, 'items' | 'discount'> & { rows: Row[]; discount: string }

const DRAFT_KEYS: Record<DocKind, string> = { proforma: 'bidix_proforma_taslak', teklif: 'bidix_teklif_taslak' }
export const LOAD_SAMPLE_EVENT = 'bidix:proforma-ornek'
/** Sayfadaki meslek düğmeleri bu olayla forma kalem yükler (detail: meslek anahtarı) */
export const LOAD_PROFESSION_EVENT = 'bidix:teklif-meslek'
let nextId = 1
const newRow = (r: Partial<Row> = {}): Row => ({ id: nextId++, name: '', qty: '1', unit: 'adet', price: '', discount: '', vat: '20', ...r })
const today = () => new Date().toISOString().slice(0, 10)
const inDays = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10)

function initialState(kind: DocKind = 'proforma'): State {
  return {
    kind,
    lang: 'tr',
    currency: 'TRY',
    number: '',
    date: today(),
    validity: kind === 'teklif' ? inDays(15) : '15 gün',
    delivery: '',
    deliveryTime: '',
    payment: '',
    bank: '',
    notes: '',
    seller: { name: '', address: '', tax: '', contact: '' },
    buyer: { name: '', address: '', tax: '', contact: '' },
    rows: [newRow()],
    discount: '',
    logo: null,
  }
}

const numText = (n: number) => (n ? formatQty(n) : '')
function sampleState(): State {
  const { items, discount, ...rest } = SAMPLE_DOC
  return {
    ...rest,
    seller: { ...rest.seller },
    buyer: { ...rest.buyer },
    rows: items.map((it) =>
      newRow({ name: it.name, qty: numText(it.qty), unit: it.unit, price: formatQty(it.price), discount: numText(it.discount), vat: String(it.vat) }),
    ),
    discount: numText(discount),
  }
}

/** Boş = 0; anlaşılamayan giriş = null (hata olarak gösterilir) */
function readNum(raw: string): number | null {
  if (!raw.trim()) return 0
  const n = parseTrNumber(raw.replace('%', ''))
  return Number.isFinite(n) && n >= 0 ? n : null
}

const inputCls =
  'h-11 w-full min-w-0 rounded-lg border bg-background px-3 text-base outline-none transition-colors focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 aria-[invalid=true]:border-red-500'

function TextField({
  label,
  value,
  onChange,
  placeholder,
  list,
  type = 'text',
  multiline,
  className,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  list?: string
  type?: string
  multiline?: boolean
  className?: string
}) {
  const id = useId()
  return (
    <div className={cn('min-w-0 space-y-1.5', className)}>
      <label htmlFor={id} className="block text-sm font-medium">{label}</label>
      {multiline ? (
        <textarea id={id} value={value} placeholder={placeholder} rows={2} onChange={(e) => onChange(e.target.value)} className={cn(inputCls, 'h-auto min-h-11 py-2.5')} />
      ) : (
        <input id={id} type={type} value={value} placeholder={placeholder} list={list} onChange={(e) => onChange(e.target.value)} className={inputCls} />
      )}
    </div>
  )
}

function NumField({ label, value, onChange, suffix, placeholder, className }: { label: string; value: string; onChange: (v: string) => void; suffix?: string; placeholder?: string; className?: string }) {
  const id = useId()
  const invalid = readNum(value) == null
  return (
    <div className={cn('min-w-0 space-y-1.5', className)}>
      <label htmlFor={id} className="block text-sm font-medium">{label}</label>
      <div className="relative">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={invalid}
          aria-describedby={invalid ? `${id}-err` : undefined}
          className={cn(inputCls, 'tabular-nums', suffix && 'pr-9')}
        />
        {suffix && <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted-foreground">{suffix}</span>}
      </div>
      {invalid && <p id={`${id}-err`} className="text-xs text-red-600 dark:text-red-400">Sayı anlaşılamadı. Örnek: 1.250,50</p>}
    </div>
  )
}

function Card({ title, children, aside }: { title: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <fieldset className="min-w-0 rounded-2xl border bg-card p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <legend className="float-left text-base font-semibold">{title}</legend>
        {aside}
      </div>
      <div className="clear-both mt-4 space-y-4">{children}</div>
    </fieldset>
  )
}

function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  const name = useId()
  return (
    <div role="radiogroup" aria-label={label} className="min-w-0 space-y-1.5">
      <span className="block text-sm font-medium">{label}</span>
      <div className="flex rounded-lg border p-1">
        {options.map((o) => (
          <label
            key={o.value}
            className={cn(
              'flex h-9 flex-1 cursor-pointer items-center justify-center rounded-md text-sm font-medium transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-emerald-600/40',
              value === o.value ? 'bg-emerald-700 text-white' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="sr-only" />
            {o.label}
          </label>
        ))}
      </div>
    </div>
  )
}

function PartyFields({ title, value, onChange }: { title: string; value: Party; onChange: (p: Party) => void }) {
  const set = (k: keyof Party) => (v: string) => onChange({ ...value, [k]: v })
  return (
    <Card title={title}>
      <TextField label="Firma / kişi adı" value={value.name} onChange={set('name')} />
      <TextField label="Adres" value={value.address} onChange={set('address')} multiline />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Vergi dairesi / no" value={value.tax} onChange={set('tax')} />
        <TextField label="Telefon / e-posta" value={value.contact} onChange={set('contact')} />
      </div>
    </Card>
  )
}

/** Logoyu küçültüp PNG/JPEG data adresine çevirir (PDF'e gömülür, sunucuda saklanmaz). */
async function shrinkLogo(file: File): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image()
      i.onload = () => resolve(i)
      i.onerror = reject
      i.src = url
    })
    const scale = Math.min(1, 480 / img.width, 200 / img.height)
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(img.width * scale))
    canvas.height = Math.max(1, Math.round(img.height * scale))
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL(file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png', 0.9)
  } finally {
    URL.revokeObjectURL(url)
  }
}

const TEXT = {
  proforma: {
    number: 'Proforma no',
    numberPh: 'Örn. PRF-2026-001',
    seller: 'Satıcı (senin firman)',
    buyer: 'Alıcı (müşterin)',
    terms: 'Teslim ve ödeme koşulları',
    fallbackName: 'proforma-fatura.pdf',
    done: 'Proforma PDF indirildi.',
    event: 'tool_proforma_pdf',
  },
  teklif: {
    number: 'Teklif no',
    numberPh: 'Örn. TKL-2026-001',
    seller: 'Teklifi veren (senin firman)',
    buyer: 'Müşteri',
    terms: 'İş süresi ve ödeme koşulları',
    fallbackName: 'fiyat-teklifi.pdf',
    done: 'Fiyat teklifi PDF indirildi.',
    event: 'tool_teklif_pdf',
  },
}

function professionRows(key: string): Row[] | null {
  const p = professionByKey(key)
  return p ? p.items.map((it) => newRow({ name: it.name, unit: it.unit, vat: String(it.vat), qty: '1', price: '' })) : null
}

export function ProformaForm({ kind = 'proforma' }: { kind?: DocKind }) {
  const T = TEXT[kind]
  const DRAFT_KEY = DRAFT_KEYS[kind]
  const [s, setS] = useState<State>(() => initialState(kind))
  const [profession, setProfession] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const loaded = useRef(false)
  const formRef = useRef<HTMLFormElement>(null)

  // Taslak yalnızca bu tarayıcıda saklanır.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY)
      if (raw) {
        const d = JSON.parse(raw) as State
        if (Array.isArray(d.rows) && d.seller && d.buyer) {
          // Taslak ilk çizimden sonra yüklenir; sunucudan gelen HTML ile uyuşmazlık olmaz.
          setS({ ...initialState(kind), ...d, kind, rows: d.rows.map((r) => newRow({ ...r, id: nextId++ })) })
        }
      }
    } catch {}
    loaded.current = true
    const onSample = () => {
      setS(sampleState())
      setError(null)
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
    const onProfession = (e: Event) => {
      const key = (e as CustomEvent<string>).detail
      const rows = professionRows(key)
      if (!rows) return
      setProfession(key)
      setS((p) => ({ ...p, rows }))
      setError(null)
      document.getElementById('teklif-kalemler')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      toast.success(`${professionByKey(key)!.name} kalemleri yüklendi. Birim fiyatları sen yaz.`)
    }
    if (kind === 'proforma') window.addEventListener(LOAD_SAMPLE_EVENT, onSample)
    else window.addEventListener(LOAD_PROFESSION_EVENT, onProfession)
    return () => {
      window.removeEventListener(LOAD_SAMPLE_EVENT, onSample)
      window.removeEventListener(LOAD_PROFESSION_EVENT, onProfession)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!loaded.current) return
    const t = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(s))
      } catch {}
    }, 400)
    return () => clearTimeout(t)
  }, [s, DRAFT_KEY])

  const set = <K extends keyof State>(k: K) => (v: State[K]) => setS((p) => ({ ...p, [k]: v }))
  const setRow = (id: number, patch: Partial<Row>) => setS((p) => ({ ...p, rows: p.rows.map((r) => (r.id === id ? { ...r, ...patch } : r)) }))

  const parsedRows = s.rows.map((r) => ({ r, qty: readNum(r.qty), price: readNum(r.price), discount: readNum(r.discount), vat: readNum(r.vat) }))
  const discount = readNum(s.discount)
  const totals = useMemo(
    () =>
      calcProforma(
        parsedRows.map((p) => ({ qty: p.qty ?? 0, price: p.price ?? 0, discount: p.discount ?? 0, vat: p.vat ?? 0 })),
        discount ?? 0,
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [s.rows, s.discount],
  )
  const cur = currencyLabel(s.currency, 'tr')

  function validate(): string | null {
    const filled = parsedRows.filter(({ r }) => r.name.trim() || r.price.trim())
    if (!filled.length) return 'En az bir kalemin adını ve birim fiyatını yaz.'
    if (filled.some(({ r }) => !r.name.trim())) return 'Fiyat yazdığın her kalemin adını da yaz.'
    if (kind === 'teklif' && filled.some(({ r }) => !r.price.trim())) return 'Fiyatı boş kalemler var: birim fiyatını yaz ya da o kalemi sil.'
    if (parsedRows.some((p) => p.qty == null || p.price == null || p.discount == null || p.vat == null) || discount == null) {
      return 'Kırmızı işaretli sayıları düzelt (örnek: 1.250,50).'
    }
    if (filled.some((p) => (p.discount ?? 0) > 100 || (p.vat ?? 0) > 100) || (discount ?? 0) > 100) return 'İskonto ve KDV oranı 0 ile 100 arasında olmalı.'
    return null
  }

  async function download() {
    const err = validate()
    setError(err)
    if (err) return
    const doc: ProformaDoc = {
      ...s,
      kind,
      discount: discount ?? 0,
      items: parsedRows
        .filter(({ r }) => r.name.trim())
        .map((p) => ({ name: p.r.name.trim(), qty: p.qty ?? 0, unit: p.r.unit.trim(), price: p.price ?? 0, discount: p.discount ?? 0, vat: p.vat ?? 0 })),
    }
    setBusy(true)
    try {
      const res = await fetch('/api/proforma/pdf', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(doc) })
      if (!res.ok) {
        const j = await res.json().catch(() => null)
        throw new Error(j?.error || 'PDF oluşturulamadı, lütfen tekrar dene.')
      }
      const blob = await res.blob()
      const name = /filename="([^"]+)"/.exec(res.headers.get('Content-Disposition') ?? '')?.[1] ?? T.fallbackName
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = name
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
      track(T.event)
      toast.success(T.done)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'PDF oluşturulamadı.')
    } finally {
      setBusy(false)
    }
  }

  async function onLogo(file: File | undefined) {
    if (!file) return
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) return toast.error('Logo PNG, JPG ya da WEBP olmalı.')
    if (file.size > 5 * 1024 * 1024) return toast.error('Logo 5 MB’tan küçük olmalı.')
    try {
      set('logo')(await shrinkLogo(file))
    } catch {
      toast.error('Logo okunamadı, başka bir dosya dene.')
    }
  }

  const logoId = useId()

  return (
    <form
      ref={formRef}
      id={kind === 'teklif' ? 'teklif-formu' : 'proforma-formu'}
      onSubmit={(e) => {
        e.preventDefault()
        download()
      }}
      className="scroll-mt-20 space-y-4"
      noValidate
    >
      <Card title="Belge bilgileri">
        <div className="grid gap-4 sm:grid-cols-2">
          <Segmented<Lang> label="Dil" value={s.lang} onChange={set('lang')} options={[{ value: 'tr', label: 'Türkçe' }, { value: 'en', label: 'İngilizce' }]} />
          <Segmented<Currency> label="Para birimi" value={s.currency} onChange={set('currency')} options={CURRENCIES.map((c) => ({ value: c, label: currencyLabel(c, 'tr') }))} />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <TextField label={T.number} value={s.number} onChange={set('number')} placeholder={T.numberPh} />
          <TextField label="Tarih" type="date" value={s.date} onChange={set('date')} />
          {kind === 'teklif' ? (
            <TextField label="Geçerlilik tarihi" type="date" value={s.validity} onChange={set('validity')} />
          ) : (
            <TextField label="Geçerlilik" value={s.validity} onChange={set('validity')} placeholder="Örn. 15 gün" />
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {s.logo ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.logo} alt="Yüklenen logo" className="h-12 max-w-40 rounded border bg-white object-contain p-1" />
              <button type="button" onClick={() => set('logo')(null)} className="inline-flex h-10 items-center gap-1.5 rounded-full border px-3 text-sm hover:bg-muted">
                <Trash2 className="size-4" aria-hidden /> Logoyu kaldır
              </button>
            </>
          ) : (
            <label htmlFor={logoId} className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border px-4 text-sm font-medium hover:bg-muted has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-emerald-600/40">
              <ImagePlus className="size-4" aria-hidden /> Logo ekle (isteğe bağlı)
              <input id={logoId} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => onLogo(e.target.files?.[0])} />
            </label>
          )}
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <PartyFields title={T.seller} value={s.seller} onChange={set('seller')} />
        <PartyFields title={T.buyer} value={s.buyer} onChange={set('buyer')} />
      </div>

      <div id="teklif-kalemler" className="scroll-mt-20">
      <Card title="Kalemler" aside={<span className="text-sm text-muted-foreground">{s.rows.length} kalem</span>}>
        {kind === 'teklif' && (
          <ProfessionSelect
            value={profession}
            onChange={(key) => {
              setProfession(key)
              const rows = key ? professionRows(key) : null
              if (rows) setS((p) => ({ ...p, rows }))
            }}
          />
        )}
        <ol className="space-y-4">
          {s.rows.map((r, i) => {
            const line = totals.lines[i]
            return (
              <li key={r.id} className="rounded-xl border bg-muted/30 p-3 sm:p-4">
                <div className="flex items-end gap-2">
                  <TextField label={`${i + 1}. ürün / hizmet`} value={r.name} onChange={(v) => setRow(r.id, { name: v })} placeholder={kind === 'teklif' ? 'Örn. Priz montajı' : 'Örn. Pamuklu tişört'} className="flex-1" />
                  <button
                    type="button"
                    onClick={() => setS((p) => ({ ...p, rows: p.rows.length > 1 ? p.rows.filter((x) => x.id !== r.id) : [newRow()] }))}
                    className="flex size-11 shrink-0 items-center justify-center rounded-lg border text-muted-foreground hover:bg-muted hover:text-foreground"
                    aria-label={`${i + 1}. kalemi sil`}
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
                  <NumField label="Miktar" value={r.qty} onChange={(v) => setRow(r.id, { qty: v })} />
                  <TextField label="Birim" value={r.unit} onChange={(v) => setRow(r.id, { unit: v })} list="proforma-birimler" />
                  <NumField label={`Birim fiyat (${cur})`} value={r.price} onChange={(v) => setRow(r.id, { price: v })} placeholder="1.250,50" className="col-span-2 sm:col-span-1" />
                  <NumField label="İskonto" value={r.discount} onChange={(v) => setRow(r.id, { discount: v })} suffix="%" placeholder="0" />
                  <NumField label="KDV" value={r.vat} onChange={(v) => setRow(r.id, { vat: v })} suffix="%" />
                </div>
                <p className="mt-2 text-right text-sm text-muted-foreground">
                  Tutar (KDV hariç): <span className="font-medium tabular-nums text-foreground">{formatAmount(line?.net ?? 0)} {cur}</span>
                </p>
              </li>
            )
          })}
        </ol>
        <button type="button" onClick={() => setS((p) => ({ ...p, rows: [...p.rows, newRow()] }))} className="inline-flex h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-medium hover:bg-muted">
          <Plus className="size-4" aria-hidden /> Kalem ekle
        </button>
        <NumField label="Genel iskonto (ara toplama)" value={s.discount} onChange={set('discount')} suffix="%" placeholder="0" className="max-w-56" />
      </Card>
      </div>

      <Card title={T.terms}>
        <div className="grid gap-4 sm:grid-cols-2">
          {kind === 'teklif' ? (
            <TextField label="İş / teslim süresi" value={s.deliveryTime} onChange={set('deliveryTime')} placeholder="Örn. Onaydan sonra 10 iş günü" className="sm:col-span-2" />
          ) : (
            <>
              <TextField label="Teslim şekli" value={s.delivery} onChange={set('delivery')} list="proforma-teslim" placeholder="Örn. EXW İstanbul" />
              <TextField label="Teslim süresi" value={s.deliveryTime} onChange={set('deliveryTime')} placeholder="Örn. Siparişten sonra 10 iş günü" />
            </>
          )}
          <TextField label="Ödeme koşulu" value={s.payment} onChange={set('payment')} list="proforma-odeme" placeholder="Örn. %30 avans, kalanı teslimde" className="sm:col-span-2" />
          <TextField label="Banka bilgileri (IBAN)" value={s.bank} onChange={set('bank')} multiline className="sm:col-span-2" />
          <TextField label="Not" value={s.notes} onChange={set('notes')} multiline className="sm:col-span-2" />
        </div>
      </Card>

      <div className="rounded-2xl border bg-card p-4 sm:p-5" aria-live="polite">
        <dl className="space-y-1.5 text-sm">
          {totals.lineDiscount > 0 && (
            <Line label="Satır iskontoları" value={`−${formatAmount(totals.lineDiscount)} ${cur}`} />
          )}
          <Line label="Ara toplam" value={`${formatAmount(totals.subtotal)} ${cur}`} />
          {totals.globalDiscount > 0 && <Line label={`Genel iskonto (%${formatQty(discount ?? 0)})`} value={`−${formatAmount(totals.globalDiscount)} ${cur}`} />}
          {totals.vatByRate.map((v) => (
            <Line key={v.rate} label={`KDV (%${formatQty(v.rate)})`} value={`${formatAmount(v.amount)} ${cur}`} />
          ))}
          <div className="flex items-baseline justify-between gap-3 border-t pt-2.5">
            <dt className="font-semibold">Genel toplam</dt>
            <dd className="text-2xl font-semibold tabular-nums tracking-tight">
              {formatAmount(totals.grand)} {cur}
            </dd>
          </div>
        </dl>
        {error && (
          <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </p>
        )}
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <button type="submit" disabled={busy} className="inline-flex h-12 items-center sm:flex-1 justify-center gap-2 rounded-full bg-emerald-700 px-5 font-medium text-white hover:bg-emerald-800 disabled:opacity-70">
            {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Download className="size-5" aria-hidden />}
            {busy ? 'PDF hazırlanıyor…' : `PDF indir (${s.lang === 'tr' ? 'Türkçe' : 'İngilizce'})`}
          </button>
          <button
            type="button"
            onClick={() => {
              setS(initialState(kind))
              setProfession('')
              setError(null)
            }}
            className="inline-flex h-12 items-center justify-center gap-1.5 rounded-full border px-5 text-sm font-medium hover:bg-muted"
          >
            <RotateCcw className="size-4" aria-hidden /> Formu temizle
          </button>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Bilgilerin yalnızca PDF’i oluşturmak için kullanılır, saklanmaz. Taslağın bu tarayıcıda kalır.
        </p>
      </div>

      <div className="rounded-2xl border border-emerald-600/30 bg-emerald-500/5 p-4 sm:p-5">
        {kind === 'teklif' ? (
          <p className="text-sm leading-relaxed">
            <strong>PDF’i indirdikten sonra teklifin elinden çıkar.</strong> Bidix’e kaydedersen müşterinin teklifi açıp açmadığını görür, kabul ya da
            ret yanıtını takip edersin; aynı teklifi sonra kopyalayıp güncelleyebilirsin.
          </p>
        ) : (
          <p className="text-sm leading-relaxed">
            <strong>Proforma fatura resmî fatura yerine geçmez.</strong> Satış gerçekleşince e-Fatura ya da e-Arşiv fatura düzenlemen gerekir. Proformayı
            müşterine teklif ve ön bilgi olarak gönderirsin.
          </p>
        )}
        <Link
          href="/register?teklif=1"
          data-track={kind === 'teklif' ? 'cta_teklif_save' : 'cta_proforma_save'}
          className="mt-3 inline-flex h-11 items-center rounded-full bg-foreground px-5 text-sm font-medium text-background hover:opacity-90"
        >
          {kind === 'teklif' ? 'Teklifini kaydet ve takip et' : 'Proformanı Bidix’te kaydet'}
        </Link>
        <p className="mt-2 text-xs text-muted-foreground">Ücretsiz hesapla müşterilerini, ürünlerini ve tekliflerini sakla; firma bilgilerin her teklife otomatik gelsin.</p>
      </div>

      <datalist id="proforma-birimler">
        {['adet', 'kg', 'ton', 'metre', 'm²', 'm³', 'litre', 'paket', 'koli', 'saat', 'gün', 'hizmet'].map((u) => <option key={u} value={u} />)}
      </datalist>
      <datalist id="proforma-teslim">
        {['Alıcı adresine teslim', 'Fabrika teslim', 'EXW (Ex Works)', 'FCA (Free Carrier)', 'FOB (Free On Board)', 'CFR (Cost and Freight)', 'CIF (Cost, Insurance and Freight)', 'DAP (Delivered at Place)', 'DDP (Delivered Duty Paid)'].map((u) => (
          <option key={u} value={u} />
        ))}
      </datalist>
      <datalist id="proforma-odeme">
        {['Peşin', '%30 avans, kalanı teslimden önce', '30 gün vadeli', 'Havale / EFT ile peşin', 'Akreditif (L/C)', 'Vesaik mukabili (CAD)', 'Advance payment (T/T)'].map((u) => (
          <option key={u} value={u} />
        ))}
      </datalist>
    </form>
  )
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  )
}

/** Sayfadaki “Bu örneği forma yükle” düğmesi */
export function LoadSampleButton() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(LOAD_SAMPLE_EVENT))}
      className="inline-flex h-11 items-center rounded-full border px-4 text-sm font-medium hover:bg-muted"
    >
      Bu örneği forma yükle
    </button>
  )
}

function ProfessionSelect({ value, onChange }: { value: string; onChange: (key: string) => void }) {
  const id = useId()
  return (
    <div className="space-y-1.5 rounded-xl border border-dashed p-3">
      <label htmlFor={id} className="block text-sm font-medium">Mesleğe göre hazır kalemler</label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={cn(inputCls, 'appearance-auto')}>
        <option value="">Meslek seç (isteğe bağlı)</option>
        {PROFESSIONS.map((p) => (
          <option key={p.key} value={p.key}>{p.name}</option>
        ))}
      </select>
      <p className="text-xs text-muted-foreground">Seçince kalem adları ve birimleri gelir; fiyatlar boş kalır, kendi fiyatını yazarsın. Mevcut kalemlerin yerine geçer.</p>
    </div>
  )
}

/** Sayfadaki “Bu kalemleri forma yükle” düğmesi */
export function LoadProfessionButton({ professionKey, name }: { professionKey: string; name: string }) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new CustomEvent(LOAD_PROFESSION_EVENT, { detail: professionKey }))}
      className="inline-flex h-10 items-center rounded-full border px-4 text-sm font-medium hover:bg-muted"
      aria-label={`${name} kalemlerini forma yükle`}
    >
      Forma yükle
    </button>
  )
}
