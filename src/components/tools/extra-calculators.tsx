'use client'

import { useId, useState } from 'react'
import { cn } from '@/lib/utils'
import { Field, Result, fieldProps, grid, useNum, useTrackOnce, useUsed } from '@/components/tools/percent-calculator'
import { formatMoneyTr, formatPct, formatTr, originalPrice, priceForMargin, vatFromGross, vatFromNet } from '@/lib/tools/percent'

const KDV_RATES = ['20', '10', '1'] as const

export function Card({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-4 rounded-2xl border bg-card p-4 sm:p-6">
      {title && <h2 className="text-lg font-semibold tracking-tight">{title}</h2>}
      {children}
    </div>
  )
}

export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: { id: T; label: string }[]
  value: T
  onChange: (v: T) => void
}) {
  const name = useId()
  return (
    <fieldset>
      <legend className="text-sm font-medium">{label}</legend>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {options.map((o) => (
          <label
            key={o.id}
            className={cn(
              'cursor-pointer rounded-full border px-3.5 py-1.5 text-sm transition-colors focus-within:ring-2 focus-within:ring-emerald-600',
              value === o.id ? 'border-foreground bg-foreground text-background' : 'hover:bg-muted',
            )}
          >
            <input type="radio" name={name} value={o.id} checked={value === o.id} onChange={() => onChange(o.id)} className="sr-only" />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** KDV hariç ↔ KDV dahil hesaplama (%1, %10, %20 ya da başka oran). */
export function KdvCalculator() {
  const onUse = useTrackOnce('tool_kdv_used')
  const [dir, setDir] = useState<'haric' | 'dahil'>('haric')
  const [rateSel, setRateSel] = useState<(typeof KDV_RATES)[number] | 'diger'>('20')
  const amount = useNum()
  const custom = useNum()
  const rate = rateSel === 'diger' ? custom.n : Number(rateSel)
  const r = dir === 'haric' ? vatFromNet(amount.n, rate) : vatFromGross(amount.n, rate)
  useUsed(r.gross, onUse)
  const rateText = rate == null ? '—' : formatTr(rate)
  const main = dir === 'haric' ? r.gross : r.net

  return (
    <Card>
      <Segmented
        label="Elindeki tutar"
        value={dir}
        onChange={setDir}
        options={[
          { id: 'haric', label: 'KDV hariç' },
          { id: 'dahil', label: 'KDV dahil' },
        ]}
      />
      <Segmented
        label="KDV oranı"
        value={rateSel}
        onChange={setRateSel}
        options={[...KDV_RATES.map((k) => ({ id: k, label: `%${k}` })), { id: 'diger' as const, label: 'Diğer' }]}
      />
      <div className={grid}>
        <Field label={dir === 'haric' ? 'KDV hariç tutar' : 'KDV dahil tutar'} {...fieldProps(amount)} suffix="₺" placeholder="Örn. 1.250,50" />
        {rateSel === 'diger' && <Field label="KDV oranı (%)" {...fieldProps(custom)} suffix="%" placeholder="Örn. 18" />}
      </div>
      <Result
        title={dir === 'haric' ? 'KDV dahil tutar' : 'KDV hariç tutar'}
        value={main == null ? null : `${formatMoneyTr(main)} ₺`}
        copy={main == null ? undefined : formatMoneyTr(main)}
        hint={rateSel === 'diger' && custom.n != null && custom.n < 0 ? 'KDV oranı eksi olamaz.' : undefined}
        cta
        extra={
          main != null && (
            <dl className="mt-3 grid gap-2 sm:grid-cols-3">
              {[
                ['KDV hariç', r.net],
                [`KDV (%${rateText})`, r.vat],
                ['KDV dahil', r.gross],
              ].map(([k, v]) => (
                <div key={k as string} className="rounded-lg border bg-background p-3">
                  <dt className="text-xs text-muted-foreground">{k}</dt>
                  <dd className="mt-0.5 text-lg font-semibold tabular-nums">{formatMoneyTr(v as number)} ₺</dd>
                </div>
              ))}
            </dl>
          )
        }
        formula={
          main != null &&
          (dir === 'haric' ? (
            <>
              KDV = {amount.shown} × {rateText} ÷ 100 = {formatMoneyTr(r.vat)} · Dahil = {amount.shown} + {formatMoneyTr(r.vat)} = {formatMoneyTr(r.gross)}
            </>
          ) : (
            <>
              Hariç = {amount.shown} ÷ (1 + {rateText} ÷ 100) = {formatMoneyTr(r.net)} · KDV = {amount.shown} − {formatMoneyTr(r.net)} = {formatMoneyTr(r.vat)}
            </>
          ))
        }
      />
    </Card>
  )
}

/** İndirimli fiyattan indirimsiz fiyatı bulur. */
export function OriginalPriceCalculator() {
  const onUse = useTrackOnce('tool_original_price_used')
  const final = useNum()
  const rate = useNum()
  const r = originalPrice(final.n, rate.n)
  useUsed(r.original, onUse)
  return (
    <Card title="İndirimli fiyattan eski fiyatı bul">
      <div className={grid}>
        <Field label="İndirimli fiyat" {...fieldProps(final)} suffix="₺" placeholder="Örn. 800" />
        <Field label="İndirim oranı" {...fieldProps(rate)} suffix="%" placeholder="Örn. 20" />
      </div>
      <Result
        title="İndirimsiz (eski) fiyat"
        value={r.original == null ? null : `${formatMoneyTr(r.original)} ₺`}
        copy={r.original == null ? undefined : formatMoneyTr(r.original)}
        hint={rate.n != null && (rate.n >= 100 || rate.n < 0) ? 'İndirim oranı 0 ile 100 arasında olmalı.' : undefined}
        extra={r.saved != null && <p className="mt-2 text-sm text-muted-foreground">Yapılan indirim: <b className="tabular-nums text-foreground">{formatMoneyTr(r.saved)} ₺</b></p>}
        formula={
          r.original != null && (
            <>
              Eski fiyat = {final.shown} ÷ (1 − {rate.shown} ÷ 100) = {formatMoneyTr(r.original)}
            </>
          )
        }
      />
    </Card>
  )
}

/** Maliyet ve hedef kâr marjından satış fiyatı. */
export function MarginPriceCalculator() {
  const onUse = useTrackOnce('tool_margin_price_used')
  const cost = useNum()
  const margin = useNum()
  const r = priceForMargin(cost.n, margin.n)
  useUsed(r.price, onUse)
  return (
    <Card title="Hedef kâr marjına göre satış fiyatı">
      <div className={grid}>
        <Field label="Maliyet" {...fieldProps(cost)} suffix="₺" placeholder="Örn. 800" />
        <Field label="Hedef kâr marjı" {...fieldProps(margin)} suffix="%" placeholder="Örn. 20" />
      </div>
      <Result
        title="Satış fiyatı"
        value={r.price == null ? null : `${formatMoneyTr(r.price)} ₺`}
        copy={r.price == null ? undefined : formatMoneyTr(r.price)}
        hint={margin.n != null && margin.n >= 100 ? 'Kâr marjı %100 veya üstü olamaz: satış fiyatının tamamı kâr olamaz.' : undefined}
        cta
        extra={
          r.price != null && (
            <p className="mt-2 text-sm text-muted-foreground">
              Kâr: <b className="tabular-nums text-foreground">{formatMoneyTr(r.profit)} ₺</b>
              {r.markup != null && (
                <>
                  {' '}· Maliyet üzerinden oran: <b className="tabular-nums text-foreground">{formatPct(r.markup)}</b>
                </>
              )}
            </p>
          )
        }
        formula={
          r.price != null && (
            <>
              Satış = {cost.shown} ÷ (1 − {margin.shown} ÷ 100) = {formatMoneyTr(r.price)}
            </>
          )
        }
      />
    </Card>
  )
}
