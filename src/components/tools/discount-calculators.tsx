'use client'

import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { discountRate, formatMoneyTr, formatPct, formatTr, iskonto, originalPrice, parseTr, percentDiscount } from '@/lib/tools/percent'
import { Field, fieldProps, grid, Result, useNum, useTrackOnce, useUsed } from './percent-calculator'
import { Segmented } from './extra-calculators'

const MAX_RATES = 10
const VAT_OPTIONS = [
  { id: '0', label: 'KDV yok' },
  { id: '1', label: '%1' },
  { id: '10', label: '%10' },
  { id: '20', label: '%20' },
] as const

/** Fiyat + istenen sayıda iskonto + isteğe bağlı KDV. */
export function IskontoCalculator() {
  const onUse = useTrackOnce('tool_iskonto_used')
  const price = useNum()
  const [rates, setRates] = useState<string[]>(['', ''])
  const [vat, setVat] = useState<(typeof VAT_OPTIONS)[number]['id']>('0')
  const parsed = rates.map(parseTr)
  const r = iskonto(price.n, parsed, Number(vat))
  useUsed(r.net, onUse)
  const steps = r.steps.map((s) => `(1 − ${formatTr(s.rate / 100, 4)})`).join(' × ')

  return (
    <div className="space-y-4 rounded-2xl border bg-card p-4 sm:p-6">
      <Field label="Fiyat (KDV hariç)" {...fieldProps(price)} suffix="₺" placeholder="Örn. 1.000" />
      <fieldset className="space-y-2">
        <legend className="mb-1.5 text-sm font-medium">İskonto oranları (sırayla uygulanır)</legend>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {rates.map((v, i) => (
            <div key={i} className="flex items-end gap-1">
              <div className="min-w-0 flex-1">
                <Field
                  label={`${i + 1}. iskonto`}
                  value={v}
                  onChange={(nv) => setRates((p) => p.map((x, j) => (j === i ? nv : x)))}
                  suffix="%"
                  placeholder={i === 0 ? 'Örn. 10' : i === 1 ? 'Örn. 5' : ''}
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
                  <X className="size-4" aria-hidden />
                </button>
              )}
            </div>
          ))}
        </div>
        {rates.length < MAX_RATES && (
          <button
            type="button"
            onClick={() => setRates((p) => [...p, ''])}
            className="inline-flex h-10 items-center gap-1.5 rounded-full px-1 text-sm font-medium text-emerald-700 hover:underline dark:text-emerald-400"
          >
            <Plus className="size-4" aria-hidden /> İskonto ekle
          </button>
        )}
      </fieldset>
      <Segmented label="KDV (isteğe bağlı)" options={[...VAT_OPTIONS]} value={vat} onChange={setVat} />
      <Result
        title="Net fiyat (iskontolu, KDV hariç)"
        value={r.net == null ? null : `${formatMoneyTr(r.net)} ₺`}
        copy={r.net == null ? undefined : formatMoneyTr(r.net)}
        hint={r.invalidRate ? 'İskonto oranı 0 ile 100 arasında olmalı.' : undefined}
        cta="Bu iskontoyla teklif oluştur"
        extra={
          r.net != null && (
            <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
              <Stat label="İskonto tutarı" value={`${formatMoneyTr(r.saved)} ₺`} />
              <Stat label="Toplam iskonto oranı" value={formatPct(r.totalRate)} />
              {r.gross != null && <Stat label={`KDV (%${vat})`} value={`${formatMoneyTr(r.vat)} ₺`} />}
              {r.gross != null && <Stat label="KDV dahil tutar" value={`${formatMoneyTr(r.gross)} ₺`} strong />}
              {r.steps.length > 1 && (
                <ol className="list-inside list-decimal text-muted-foreground sm:col-span-2">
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
          r.net != null &&
          `${price.shown} × ${steps} = ${formatMoneyTr(r.net)}${r.gross != null ? ` · ${formatMoneyTr(r.net)} × ${formatTr(1 + Number(vat) / 100, 2)} = ${formatMoneyTr(r.gross)}` : ''}`
        }
      />
    </div>
  )
}

function Stat({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="rounded-lg border bg-background px-3 py-2">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={cn('tabular-nums', strong ? 'text-lg font-semibold' : 'font-medium')}>{value}</p>
    </div>
  )
}

const PRESETS = [10, 20, 25, 30, 40, 50, 70]
const TABS = [
  { id: 'fiyat', label: 'İndirimli fiyat' },
  { id: 'oran', label: 'İndirim oranı' },
  { id: 'eski', label: 'Eski fiyat' },
] as const

/** Yüzde indirim: hazır oran düğmeleri + eski/yeni fiyattan oran bulma. */
export function IndirimCalculator() {
  const onUse = useTrackOnce('tool_indirim_used')
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('fiyat')
  return (
    <div className="space-y-4 rounded-2xl border bg-card p-4 sm:p-6">
      <div role="tablist" aria-label="Hesap türü" className="flex gap-1 rounded-full bg-muted p-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`indirim-tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`indirim-panel-${t.id}`}
            onClick={() => setTab(t.id)}
            className={cn(
              'h-10 flex-1 whitespace-nowrap rounded-full px-1.5 text-[13px] font-medium sm:text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600',
              tab === t.id ? 'bg-background text-foreground shadow-sm' : 'text-neutral-700 hover:text-foreground dark:text-neutral-300',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`indirim-panel-${tab}`} aria-labelledby={`indirim-tab-${tab}`} className="space-y-4">
        {tab === 'fiyat' ? <PriceTab onUse={onUse} /> : tab === 'oran' ? <RateTab onUse={onUse} /> : <OldPriceTab onUse={onUse} />}
      </div>
    </div>
  )
}

function PriceTab({ onUse }: { onUse: () => void }) {
  const price = useNum()
  const rate = useNum()
  const r = percentDiscount(price.n, rate.n)
  useUsed(r.final, onUse)
  return (
    <>
      <div className={grid}>
        <Field label="Fiyat" {...fieldProps(price)} suffix="₺" placeholder="Örn. 1.000" />
        <Field label="İndirim oranı" {...fieldProps(rate)} suffix="%" placeholder="Örn. 25" />
      </div>
      <div className="flex flex-wrap gap-1.5" aria-label="Hazır indirim oranları" role="group">
        {PRESETS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => rate.setRaw(String(p))}
            aria-pressed={rate.n === p}
            className={cn(
              'h-10 min-w-14 rounded-full border px-3 text-sm font-medium tabular-nums transition-colors',
              rate.n === p ? 'border-foreground bg-foreground text-background' : 'hover:bg-muted',
            )}
          >
            %{p}
          </button>
        ))}
      </div>
      <Result
        title="İndirimli fiyat"
        value={r.final == null ? null : `${formatMoneyTr(r.final)} ₺`}
        copy={r.final == null ? undefined : formatMoneyTr(r.final)}
        hint={rate.n != null && (rate.n < 0 || rate.n > 100) ? 'İndirim oranı 0 ile 100 arasında olmalı.' : undefined}
        cta
        extra={r.final != null && <p className="mt-2 text-sm text-muted-foreground">İndirim tutarı: <b className="text-foreground">{formatMoneyTr(r.saved)} ₺</b></p>}
        formula={r.final != null && `${price.shown} × (1 − ${rate.shown} ÷ 100) = ${formatMoneyTr(r.final)}`}
      />
    </>
  )
}

function RateTab({ onUse }: { onUse: () => void }) {
  const oldP = useNum()
  const newP = useNum()
  const r = discountRate(oldP.n, newP.n)
  useUsed(r.rate, onUse)
  return (
    <>
      <div className={grid}>
        <Field label="Eski fiyat" {...fieldProps(oldP)} suffix="₺" placeholder="Örn. 1.000" />
        <Field label="Yeni (indirimli) fiyat" {...fieldProps(newP)} suffix="₺" placeholder="Örn. 700" />
      </div>
      <Result
        title="İndirim oranı"
        value={r.rate == null ? null : formatPct(r.rate)}
        hint={
          oldP.n != null && newP.n != null && newP.n > oldP.n
            ? 'Yeni fiyat eskisinden yüksek; bu bir indirim değil, zam. Zam oranı için yüzde hesaplama aracını kullan.'
            : oldP.n === 0
              ? 'Eski fiyat sıfır olamaz.'
              : undefined
        }
        extra={r.rate != null && <p className="mt-2 text-sm text-muted-foreground">İndirim tutarı: <b className="text-foreground">{formatMoneyTr(r.saved)} ₺</b></p>}
        formula={r.rate != null && `(${oldP.shown} − ${newP.shown}) ÷ ${oldP.shown} × 100 = ${formatPct(r.rate)}`}
      />
    </>
  )
}

function OldPriceTab({ onUse }: { onUse: () => void }) {
  const final = useNum()
  const rate = useNum()
  const r = originalPrice(final.n, rate.n)
  useUsed(r.original, onUse)
  return (
    <>
      <div className={grid}>
        <Field label="İndirimli fiyat" {...fieldProps(final)} suffix="₺" placeholder="Örn. 1.400" />
        <Field label="Uygulanan indirim" {...fieldProps(rate)} suffix="%" placeholder="Örn. 30" />
      </div>
      <Result
        title="İndirimsiz (eski) fiyat"
        value={r.original == null ? null : `${formatMoneyTr(r.original)} ₺`}
        copy={r.original == null ? undefined : formatMoneyTr(r.original)}
        hint={rate.n != null && rate.n >= 100 ? 'İndirim %100 ya da üstü olursa eski fiyat hesaplanamaz.' : undefined}
        extra={r.original != null && <p className="mt-2 text-sm text-muted-foreground">Yapılan indirim: <b className="text-foreground">{formatMoneyTr(r.saved)} ₺</b></p>}
        formula={r.original != null && `${final.shown} ÷ (1 − ${rate.shown} ÷ 100) = ${formatMoneyTr(r.original)}`}
      />
    </>
  )
}
