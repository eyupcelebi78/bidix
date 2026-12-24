'use client'

import { Suspense, useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { ArrowRight, Check, Copy, Plus, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { track } from '@/components/site-tracker'
import {
  change,
  discount,
  formatLikeInput,
  formatMoneyTr,
  formatPct,
  formatTr,
  increase,
  parseTr,
  percentOf,
  profit,
  ratio,
  type Num,
} from '@/lib/tools/percent'

export const PERCENT_TABS = [
  { id: 'yuzde', label: 'Sayının yüzdesi' },
  { id: 'oran', label: 'Oran' },
  { id: 'degisim', label: 'Değişim' },
  { id: 'indirim', label: 'İndirim' },
  { id: 'zam', label: 'Zam' },
  { id: 'kar', label: 'Kâr' },
] as const
export type PercentTab = (typeof PERCENT_TABS)[number]['id']

// ---------- küçük yapı taşları ----------

export function Field({
  label,
  value,
  onChange,
  suffix,
  placeholder,
  invalid,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  suffix?: string
  placeholder?: string
  invalid?: boolean
}) {
  const id = useId()
  return (
    <div className="min-w-0 space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? `${id}-err` : undefined}
          className={cn(
            'h-11 w-full rounded-lg border bg-background px-3 text-base tabular-nums outline-none transition-colors focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20',
            suffix && 'pr-10',
            invalid && 'border-red-500 focus:border-red-500 focus:ring-red-500/20',
          )}
        />
        {suffix && <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-muted-foreground">{suffix}</span>}
      </div>
      {invalid && (
        <p id={`${id}-err`} className="text-xs text-red-600 dark:text-red-400">
          Sayı anlaşılamadı. Örnek: 1.250,50
        </p>
      )}
    </div>
  )
}

/** Girilen metni okur; boşsa null, hatalıysa invalid=true */
export function useNum(initial = '') {
  const [raw, setRaw] = useState(initial)
  const n = parseTr(raw)
  return { raw, setRaw, n, invalid: raw.trim() !== '' && n == null, shown: formatLikeInput(n, raw) }
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
          setCopied(true)
          setTimeout(() => setCopied(false), 1500)
        } catch {}
      }}
      className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm font-medium hover:bg-muted"
      aria-label={`Sonucu kopyala: ${text}`}
    >
      {copied ? <Check className="size-4 text-emerald-700 dark:text-emerald-400" aria-hidden /> : <Copy className="size-4" aria-hidden />}
      {copied ? 'Kopyalandı' : 'Kopyala'}
    </button>
  )
}

export function Result({
  title,
  value,
  copy,
  formula,
  hint,
  extra,
  cta,
}: {
  title: string
  value: string | null
  copy?: string
  formula?: ReactNode
  hint?: string
  extra?: ReactNode
  cta?: boolean | string
}) {
  return (
    <div className="rounded-xl border bg-muted/40 p-4" aria-live="polite">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">{title}</p>
          <p className="mt-0.5 break-words text-3xl font-semibold tabular-nums tracking-tight">{value ?? '—'}</p>
        </div>
        {value && <CopyButton text={copy ?? value} />}
      </div>
      {value ? (
        <>
          {extra}
          {formula && (
            <p className="mt-3 border-t pt-3 text-sm text-muted-foreground">
              <span className="font-medium text-foreground">Formül: </span>
              <span className="tabular-nums">{formula}</span>
            </p>
          )}
          {cta && (
            <Link
              href="/?teklif=1"
              data-track="cta_tool_quote"
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:underline dark:text-emerald-400"
            >
              {typeof cta === 'string' ? cta : 'Bu fiyatla teklif oluştur'} <ArrowRight className="size-4" aria-hidden />
            </Link>
          )}
        </>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">{hint ?? 'Değerleri gir, sonuç yazdıkça burada görünür.'}</p>
      )}
    </div>
  )
}

export const grid = 'grid gap-3 sm:grid-cols-2'

// ---------- hesap sekmeleri ----------

function PercentOfTab({ onUse }: { onUse: () => void }) {
  const a = useNum()
  const b = useNum()
  const r = percentOf(a.n, b.n)
  useUsed(r, onUse)
  return (
    <>
      <div className={grid}>
        <Field label="Sayı (A)" {...fieldProps(a)} placeholder="Örn. 1.250" />
        <Field label="Yüzde (B)" {...fieldProps(b)} suffix="%" placeholder="Örn. 18" />
      </div>
      <Result
        title={a.n != null && b.n != null ? `${a.shown} sayısının %${b.shown}'i` : 'Sonuç'}
        value={r == null ? null : formatTr(r)}
        formula={r != null && `${a.shown} × ${b.shown} ÷ 100 = ${formatTr(r)}`}
      />
    </>
  )
}

function RatioTab({ onUse }: { onUse: () => void }) {
  const a = useNum()
  const b = useNum()
  const r = ratio(a.n, b.n)
  useUsed(r, onUse)
  return (
    <>
      <div className={grid}>
        <Field label="Sayı (A)" {...fieldProps(a)} placeholder="Örn. 30" />
        <Field label="Toplam (B)" {...fieldProps(b)} placeholder="Örn. 200" />
      </div>
      <Result
        title={a.n != null && b.n != null ? `${a.shown}, ${b.shown} sayısının yüzde kaçı` : 'Sonuç'}
        value={r == null ? null : formatPct(r)}
        hint={b.n === 0 ? 'Toplam (B) sıfır olamaz.' : undefined}
        formula={r != null && `${a.shown} ÷ ${b.shown} × 100 = ${formatPct(r)}`}
      />
    </>
  )
}

function ChangeTab({ onUse }: { onUse: () => void }) {
  const a = useNum()
  const b = useNum()
  const r = change(a.n, b.n)
  useUsed(r.pct, onUse)
  const dir = r.pct == null ? '' : r.pct > 0 ? 'artış' : r.pct < 0 ? 'azalış' : 'değişim yok'
  return (
    <>
      <div className={grid}>
        <Field label="Eski değer (A)" {...fieldProps(a)} placeholder="Örn. 100" />
        <Field label="Yeni değer (B)" {...fieldProps(b)} placeholder="Örn. 125" />
      </div>
      <Result
        title={r.pct == null ? 'Değişim' : `Değişim (${dir})`}
        value={r.pct == null ? null : `${r.pct > 0 ? '+' : ''}${formatPct(r.pct)}`}
        copy={r.pct == null ? undefined : formatPct(r.pct)}
        hint={a.n === 0 ? 'Eski değer sıfırken yüzde değişim hesaplanamaz.' : undefined}
        extra={r.diff != null && <p className="mt-1 text-sm text-muted-foreground">Fark: {formatTr(r.diff)}</p>}
        formula={r.pct != null && `(${b.shown} − ${a.shown}) ÷ ${formatLikeInput(Math.abs(a.n!), a.raw)} × 100 = ${formatPct(r.pct)}`}
      />
    </>
  )
}

function DiscountTab({ onUse }: { onUse: () => void }) {
  const price = useNum()
  const [rates, setRates] = useState<string[]>(['', ''])
  const parsed = rates.map(parseTr)
  const r = discount(price.n, parsed)
  useUsed(r.final, onUse)
  return (
    <>
      <Field label="Liste fiyatı" {...fieldProps(price)} suffix="₺" placeholder="Örn. 1.000" />
      <fieldset className="space-y-2">
        <legend className="mb-1.5 text-sm font-medium">İskonto oranları (sırayla uygulanır)</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {rates.map((v, i) => (
            <div key={i} className="flex items-end gap-1.5">
              <div className="min-w-0 flex-1">
                <Field
                  label={`${i + 1}. iskonto`}
                  value={v}
                  onChange={(nv) => setRates((p) => p.map((x, j) => (j === i ? nv : x)))}
                  suffix="%"
                  placeholder={i === 0 ? 'Örn. 10' : 'Örn. 5'}
                  invalid={v.trim() !== '' && parsed[i] == null}
                />
              </div>
              {rates.length > 1 && (
                <button
                  type="button"
                  onClick={() => setRates((p) => p.filter((_, j) => j !== i))}
                  className="mb-1 inline-flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                  aria-label={`${i + 1}. iskontoyu kaldır`}
                >
                  <X className="size-4" />
                </button>
              )}
            </div>
          ))}
        </div>
        {rates.length < 5 && (
          <button
            type="button"
            onClick={() => setRates((p) => [...p, ''])}
            className="inline-flex items-center gap-1.5 rounded-full px-1 py-1 text-sm font-medium text-emerald-700 hover:underline dark:text-emerald-400"
          >
            <Plus className="size-4" aria-hidden /> İskonto ekle
          </button>
        )}
      </fieldset>
      <Result
        title="İndirimli fiyat"
        value={r.final == null ? null : `${formatMoneyTr(r.final)} ₺`}
        copy={r.final == null ? undefined : formatMoneyTr(r.final)}
        cta
        extra={
          r.final != null && (
            <div className="mt-2 space-y-1 text-sm text-muted-foreground">
              <p>
                Toplam indirim: <b className="text-foreground">{formatPct(r.totalRate)}</b> · Kazanç: {formatMoneyTr(r.saved)} ₺
              </p>
              {r.steps.length > 1 && (
                <ol className="list-inside list-decimal">
                  {r.steps.map((s, i) => (
                    <li key={i} className="tabular-nums">
                      {formatMoneyTr(s.before)} − %{formatTr(s.rate)} = {formatMoneyTr(s.after)}
                    </li>
                  ))}
                </ol>
              )}
            </div>
          )
        }
        formula={
          r.final != null &&
          `${price.shown} × ${r.steps.map((s) => `(1 − ${formatTr(s.rate / 100, 4)})`).join(' × ')} = ${formatMoneyTr(r.final)}`
        }
      />
    </>
  )
}

function IncreaseTab({ onUse }: { onUse: () => void }) {
  const price = useNum()
  const rate = useNum()
  const r = increase(price.n, rate.n)
  useUsed(r.final, onUse)
  return (
    <>
      <div className={grid}>
        <Field label="Mevcut fiyat" {...fieldProps(price)} suffix="₺" placeholder="Örn. 1.000" />
        <Field label="Zam oranı" {...fieldProps(rate)} suffix="%" placeholder="Örn. 25" />
      </div>
      <Result
        title="Zamlı fiyat"
        value={r.final == null ? null : `${formatMoneyTr(r.final)} ₺`}
        copy={r.final == null ? undefined : formatMoneyTr(r.final)}
        extra={r.amount != null && <p className="mt-1 text-sm text-muted-foreground">Zam tutarı: {formatMoneyTr(r.amount)} ₺</p>}
        formula={r.final != null && `${price.shown} × (1 + ${formatTr(rate.n! / 100, 4)}) = ${formatMoneyTr(r.final)}`}
      />
    </>
  )
}

function ProfitTab({ onUse }: { onUse: () => void }) {
  const cost = useNum()
  const sale = useNum()
  const r = profit(cost.n, sale.n)
  useUsed(r.profit, onUse)
  return (
    <>
      <div className={grid}>
        <Field label="Maliyet (alış)" {...fieldProps(cost)} suffix="₺" placeholder="Örn. 800" />
        <Field label="Satış fiyatı" {...fieldProps(sale)} suffix="₺" placeholder="Örn. 1.000" />
      </div>
      <Result
        title={r.profit != null && r.profit < 0 ? 'Zarar' : 'Kâr tutarı'}
        value={r.profit == null ? null : `${formatMoneyTr(r.profit)} ₺`}
        copy={r.profit == null ? undefined : formatMoneyTr(r.profit)}
        cta
        extra={
          r.profit != null && (
            <dl className="mt-3 grid gap-2 sm:grid-cols-2">
              <div className="rounded-lg border bg-background p-3">
                <dt className="text-xs text-muted-foreground">Kâr marjı (kâr ÷ satış)</dt>
                <dd className="mt-0.5 text-lg font-semibold tabular-nums">{formatPct(r.margin)}</dd>
                {r.margin == null && <dd className="text-xs text-muted-foreground">Satış fiyatı sıfırken hesaplanamaz.</dd>}
              </div>
              <div className="rounded-lg border bg-background p-3">
                <dt className="text-xs text-muted-foreground">Maliyet üzerinden kâr oranı (kâr ÷ maliyet)</dt>
                <dd className="mt-0.5 text-lg font-semibold tabular-nums">{formatPct(r.markup)}</dd>
                {r.markup == null && <dd className="text-xs text-muted-foreground">Maliyet sıfırken hesaplanamaz.</dd>}
              </div>
            </dl>
          )
        }
        formula={
          r.profit != null && (
            <>
              Kâr = {sale.shown} − {cost.shown} = {formatMoneyTr(r.profit)}
              {r.margin != null && <> · Marj = {formatMoneyTr(r.profit)} ÷ {sale.shown} × 100 = {formatPct(r.margin)}</>}
              {r.markup != null && <> · Maliyet üzerinden = {formatMoneyTr(r.profit)} ÷ {cost.shown} × 100 = {formatPct(r.markup)}</>}
            </>
          )
        }
      />
    </>
  )
}

export function fieldProps(f: ReturnType<typeof useNum>) {
  return { value: f.raw, onChange: f.setRaw, invalid: f.invalid }
}

/** İlk geçerli sonuçta bir kez kullanım kaydı */
export function useUsed(value: Num, onUse: () => void) {
  useEffect(() => {
    if (value != null) onUse()
  }, [value, onUse])
}

/** Bir olayı sayfa başına bir kez kaydeden onUse geri çağrısı. */
export function useTrackOnce(event: string) {
  const used = useRef(false)
  return useCallback(() => {
    if (used.current) return
    used.current = true
    track(event)
  }, [event])
}

/** Tek hesaba odaklı sayfalar için (indirim, kâr marjı): sekmesiz kart. */
export function SingleCalculator({ kind }: { kind: 'indirim' | 'kar' }) {
  const onUse = useTrackOnce('tool_percent_used')
  return (
    <div className="space-y-4 rounded-2xl border bg-card p-4 sm:p-6">
      {kind === 'indirim' ? <DiscountTab onUse={onUse} /> : <ProfitTab onUse={onUse} />}
    </div>
  )
}

// ---------- ana bileşen ----------

export function PercentCalculator({ initialTab = 'yuzde' }: { initialTab?: PercentTab }) {
  const [tab, setTab] = useState<PercentTab>(initialTab)
  const used = useRef(false)
  const onUse = useCallback(() => {
    if (used.current) return
    used.current = true
    track('tool_percent_used')
  }, [])

  const select = (id: PercentTab) => {
    setTab(id)
    const url = new URL(window.location.href)
    if (id === 'yuzde') url.searchParams.delete('hesap')
    else url.searchParams.set('hesap', id)
    window.history.replaceState(null, '', url)
  }

  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const onKey = (e: React.KeyboardEvent, i: number) => {
    const n = PERCENT_TABS.length
    const to = e.key === 'ArrowRight' ? (i + 1) % n : e.key === 'ArrowLeft' ? (i - 1 + n) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1
    if (to < 0) return
    e.preventDefault()
    select(PERCENT_TABS[to].id)
    tabRefs.current[to]?.focus()
  }

  return (
    <div className="rounded-2xl border bg-card p-4 sm:p-6">
      <div role="tablist" aria-label="Hesap türü" className="flex flex-wrap gap-1">
        {PERCENT_TABS.map((t, i) => (
          <button
            key={t.id}
            ref={(el) => {
              tabRefs.current[i] = el
            }}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            tabIndex={tab === t.id ? 0 : -1}
            onClick={() => select(t.id)}
            onKeyDown={(e) => onKey(e, i)}
            className={cn(
              'shrink-0 rounded-full px-3.5 py-1.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600',
              tab === t.id ? 'bg-foreground text-background' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
      {PERCENT_TABS.map((t) => (
        <div
          key={t.id}
          role="tabpanel"
          id={`panel-${t.id}`}
          aria-labelledby={`tab-${t.id}`}
          hidden={tab !== t.id}
          className="mt-4 space-y-4"
        >
          {{
              yuzde: <PercentOfTab onUse={onUse} />,
              oran: <RatioTab onUse={onUse} />,
              degisim: <ChangeTab onUse={onUse} />,
              indirim: <DiscountTab onUse={onUse} />,
              zam: <IncreaseTab onUse={onUse} />,
              kar: <ProfitTab onUse={onUse} />,
            }[t.id]}
        </div>
      ))}
    </div>
  )
}

function CalculatorFromUrl() {
  const q = useSearchParams().get('hesap')
  const initial = PERCENT_TABS.find((t) => t.id === q)?.id ?? 'yuzde'
  return <PercentCalculator initialTab={initial} />
}

/** Sayfa statik kalır; ?hesap=indirim gibi bağlantılar tarayıcıda doğru sekmeyi açar. */
export function PercentCalculatorWithUrl() {
  return (
    <Suspense fallback={<PercentCalculator />}>
      <CalculatorFromUrl />
    </Suspense>
  )
}
