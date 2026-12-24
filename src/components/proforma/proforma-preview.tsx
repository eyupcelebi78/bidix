import { calcProforma, currencyLabel, formatAmount, formatDate, formatQty, formatValidity, labelsFor, type ProformaDoc } from '@/lib/proforma'

/** Doldurulmuş proformanın sayfada (sunucuda) çizilen önizlemesi. PDF ile aynı düzen. */
export function ProformaPreview({ doc }: { doc: ProformaDoc }) {
  const L = labelsFor(doc.kind, doc.lang)
  const cur = currencyLabel(doc.currency, doc.lang)
  const t = calcProforma(doc.items, doc.discount)
  const party = (title: string, p: ProformaDoc['seller']) => (
    <div className="rounded-lg border p-3">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">{title}</p>
      <p className="mt-1 font-medium">{p.name}</p>
      <p className="text-muted-foreground">{p.address}</p>
      <p className="text-muted-foreground">
        {L.tax}: {p.tax}
      </p>
      <p className="text-muted-foreground">{p.contact}</p>
    </div>
  )
  const row = (label: string, value: string, strong = false) => (
    <div className={strong ? 'flex justify-between gap-4 border-t-2 border-emerald-700 pt-2 text-base font-semibold' : 'flex justify-between gap-4'}>
      <dt className={strong ? '' : 'text-muted-foreground'}>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  )
  return (
    <figure className="rounded-2xl border bg-card p-4 text-sm shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-emerald-700 pb-3">
        <div className="flex h-12 w-28 items-center justify-center rounded border border-dashed text-xs text-muted-foreground">LOGO</div>
        <div className="text-right">
          <p className="text-lg font-bold tracking-wide text-emerald-700 dark:text-emerald-400">{L.title}</p>
          <p className="text-muted-foreground">
            {L.number}: <span className="font-medium text-foreground">{doc.number}</span>
          </p>
          <p className="text-muted-foreground">
            {L.date}: <span className="font-medium text-foreground">{formatDate(doc.date, doc.lang)}</span> · {L.validity}:{' '}
            <span className="font-medium text-foreground">{formatValidity(doc.validity, doc.lang)}</span>
          </p>
        </div>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {party(L.seller, doc.seller)}
        {party(L.buyer, doc.buyer)}
      </div>
      <div tabIndex={0} role="region" aria-label="Örnek proforma kalemleri" className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[560px] border-collapse text-left">
          <thead className="bg-emerald-500/10 text-xs text-emerald-800 dark:text-emerald-300">
            <tr>
              <th className="p-2 font-semibold">{L.no}</th>
              <th className="p-2 font-semibold">{L.item}</th>
              <th className="p-2 text-right font-semibold">{L.qty}</th>
              <th className="p-2 font-semibold">{L.unit}</th>
              <th className="p-2 text-right font-semibold">{L.price}</th>
              <th className="p-2 text-right font-semibold">{L.discount}</th>
              <th className="p-2 text-right font-semibold">{L.vat}</th>
              <th className="p-2 text-right font-semibold">
                {L.amount} ({cur})
              </th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {doc.items.map((it, i) => (
              <tr key={i} className="border-b">
                <td className="p-2 text-muted-foreground">{i + 1}</td>
                <td className="p-2">{it.name}</td>
                <td className="p-2 text-right">{formatQty(it.qty)}</td>
                <td className="p-2">{it.unit}</td>
                <td className="p-2 text-right">{formatAmount(it.price)}</td>
                <td className="p-2 text-right">{it.discount ? formatQty(it.discount) : ''}</td>
                <td className="p-2 text-right">{formatQty(it.vat)}</td>
                <td className="p-2 text-right">{formatAmount(t.lines[i].net)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_auto]">
        <dl className="space-y-1 text-muted-foreground">
          {(
            [
              [L.delivery, doc.delivery],
              [L.deliveryTime, doc.deliveryTime],
              [L.payment, doc.payment],
            ] as const
          ).map(([k, v]) => (
            <div key={k}>
              <dt className="inline font-medium text-foreground">{k}:</dt> <dd className="inline">{v}</dd>
            </div>
          ))}
        </dl>
        <dl className="space-y-1 sm:min-w-64">
          {row(L.gross, `${formatAmount(t.gross)} ${cur}`)}
          {row(L.lineDiscount, `−${formatAmount(t.lineDiscount)} ${cur}`)}
          {row(L.subtotal, `${formatAmount(t.subtotal)} ${cur}`)}
          {row(`${L.globalDiscount} (%${formatQty(doc.discount)})`, `−${formatAmount(t.globalDiscount)} ${cur}`)}
          {row(L.base, `${formatAmount(t.base)} ${cur}`)}
          {t.vatByRate.map((v) => row(`${L.vatLine} (%${formatQty(v.rate)})`, `${formatAmount(v.amount)} ${cur}`))}
          {row(L.grand, `${formatAmount(t.grand)} ${cur}`, true)}
        </dl>
      </div>
      <figcaption className="mt-4 rounded-lg bg-muted/60 px-3 py-2 text-xs text-muted-foreground">{L.disclaimer} Firmalar ve bilgiler temsilidir.</figcaption>
    </figure>
  )
}
