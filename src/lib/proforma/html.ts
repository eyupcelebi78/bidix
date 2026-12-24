import { calcProforma, currencyLabel, formatAmount, formatDate, formatQty, formatValidity, labelsFor, type ProformaDoc } from '.'

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
/** Kaçışlar ve satır sonlarını korur */
const text = (s: string) => esc(s.trim()).replace(/\r?\n/g, '<br>')

/**
 * Proforma faturanın A4 PDF'e basılacak HTML'i. Tüm kullanıcı metinleri kaçışlanır;
 * sayfada script yoktur. Boş satırlar (blankRows) boş şablon PDF'i için kullanılır.
 */
export function proformaHtml(doc: ProformaDoc, opts: { blankRows?: number } = {}): string {
  const L = labelsFor(doc.kind, doc.lang)
  const blank = opts.blankRows ?? 0
  // Boş şablonda para birimi elle yazılır
  const cur = blank ? '' : currencyLabel(doc.currency, doc.lang)
  const t = calcProforma(doc.items, doc.discount)
  const money = (n: number) => `${formatAmount(n)} ${esc(cur)}`

  const party = (title: string, p: ProformaDoc['seller']) => `
    <div class="party">
      <div class="label">${title}</div>
      <div class="pname">${text(p.name) || '&nbsp;'}</div>
      ${p.address.trim() || blank ? `<div>${text(p.address) || '&nbsp;'}</div>` : ''}
      ${p.tax.trim() || blank ? `<div><span class="muted">${L.tax}:</span> ${text(p.tax)}</div>` : ''}
      ${p.contact.trim() || blank ? `<div>${text(p.contact) || '&nbsp;'}</div>` : ''}
    </div>`

  const rows = doc.items
    .map(
      (it, i) => `
      <tr>
        <td class="c">${i + 1}</td>
        <td>${text(it.name)}</td>
        <td class="r">${formatQty(it.qty)}</td>
        <td>${esc(it.unit)}</td>
        <td class="r">${formatAmount(it.price)}</td>
        <td class="r">${it.discount ? formatQty(it.discount) : ''}</td>
        <td class="r">${formatQty(it.vat)}</td>
        <td class="r">${formatAmount(t.lines[i].net)}</td>
      </tr>`,
    )
    .join('')
  const blankRows = Array.from({ length: blank }, (_, i) => `<tr class="blank"><td class="c">${i + 1}</td>${'<td></td>'.repeat(7)}</tr>`).join('')

  const totalRow = (label: string, value: string, cls = '') => `<tr class="${cls}"><td>${label}</td><td class="r">${value}</td></tr>`
  const totals = blank
    ? [L.subtotal, L.globalDiscount, L.base, L.vatLine].map((l) => totalRow(l, '')).join('') + totalRow(`${L.grand}`, '', 'grand')
    : [
        t.lineDiscount ? totalRow(L.gross, money(t.gross)) + totalRow(L.lineDiscount, `−${money(t.lineDiscount)}`) : '',
        totalRow(L.subtotal, money(t.subtotal)),
        t.globalDiscount ? totalRow(`${L.globalDiscount} (%${formatQty(doc.discount)})`, `−${money(t.globalDiscount)}`) + totalRow(L.base, money(t.base)) : '',
        t.vatByRate.map((v) => totalRow(`${L.vatLine} (%${formatQty(v.rate)})`, money(v.amount))).join(''),
        totalRow(L.grand, money(t.grand), 'grand'),
      ].join('')

  const terms = (
    [
      [L.delivery, doc.delivery],
      [L.deliveryTime, doc.deliveryTime],
      [L.payment, doc.payment],
      [L.bank, doc.bank],
      [L.notes, doc.notes],
    ] as const
  ).filter(([k, v]) => (blank ? !(doc.kind === 'teklif' && k === L.delivery) : v.trim()))

  const meta = (
    [
      [L.number, esc(doc.number)],
      [L.date, formatDate(doc.date, doc.lang)],
      [L.validity, esc(formatValidity(doc.validity, doc.lang))],
    ] as const
  ).filter(([, v]) => blank || v)

  return `<!doctype html>
<html lang="${doc.lang}">
<head>
<meta charset="utf-8">
<title>${L.title}</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
  @page { size: A4; margin: 14mm 12mm 16mm; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: 'Inter', Arial, sans-serif; font-size: 10.5px; color: #111827; line-height: 1.45; }
  .head { display: flex; justify-content: space-between; align-items: flex-start; gap: 24px; padding-bottom: 14px; border-bottom: 2px solid #047857; }
  .logo img { max-height: 64px; max-width: 200px; object-fit: contain; }
  .logo .ph { width: 160px; height: 56px; border: 1px dashed #cbd5e1; border-radius: 6px; color: #94a3b8; display: flex; align-items: center; justify-content: center; }
  h1 { margin: 0 0 6px; font-size: 20px; letter-spacing: .5px; color: #047857; text-align: right; }
  .meta td { padding: 1px 0 1px 12px; text-align: right; }
  .meta td:first-child { color: #6b7280; }
  .meta td:last-child { font-weight: 600; min-width: 90px; }
  .parties { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin: 16px 0; }
  .party { border: 1px solid #e5e7eb; border-radius: 8px; padding: 10px 12px; min-height: 86px; }
  .label { font-size: 9px; font-weight: 600; letter-spacing: .6px; text-transform: uppercase; color: #047857; margin-bottom: 4px; }
  .pname { font-weight: 600; font-size: 11.5px; }
  .muted { color: #6b7280; }
  table.items { width: 100%; border-collapse: collapse; }
  table.items thead { display: table-header-group; }
  table.items th { background: #ecfdf5; color: #065f46; font-weight: 600; font-size: 9.5px; text-align: left; padding: 7px 6px; border-bottom: 1px solid #a7f3d0; }
  table.items td { padding: 6px; border-bottom: 1px solid #e5e7eb; vertical-align: top; }
  table.items tr { page-break-inside: avoid; }
  tr.blank td { height: 24px; }
  .r { text-align: right !important; white-space: nowrap; }
  .c { text-align: center !important; color: #6b7280; }
  .bottom { display: flex; justify-content: space-between; gap: 24px; margin-top: 14px; page-break-inside: avoid; }
  .terms { flex: 1; }
  .terms td { padding: 3px 8px 3px 0; vertical-align: top; }
  .terms td:first-child { color: #6b7280; white-space: nowrap; width: 110px; }
  .terms tr.blank td { height: 22px; border-bottom: 1px dotted #cbd5e1; }
  table.totals { width: 260px; border-collapse: collapse; align-self: flex-start; }
  table.totals td { padding: 4px 0; }
  table.totals td:first-child { color: #4b5563; padding-right: 12px; }
  table.totals tr.grand td { border-top: 2px solid #047857; padding-top: 7px; font-size: 13px; font-weight: 700; color: #111827; }
  .sign { margin-top: 26px; display: flex; justify-content: flex-end; page-break-inside: avoid; }
  .sign div { width: 200px; border-top: 1px solid #9ca3af; padding-top: 4px; text-align: center; color: #6b7280; }
  .note { margin-top: 22px; padding: 8px 10px; background: #f9fafb; border-radius: 6px; color: #4b5563; font-size: 9.5px; }
</style>
</head>
<body>
  <div class="head">
    <div class="logo">${doc.logo ? `<img src="${esc(doc.logo)}" alt="">` : blank ? '<div class="ph">LOGO</div>' : ''}</div>
    <div>
      <h1>${L.title}</h1>
      <table class="meta">${meta.map(([k, v]) => `<tr><td>${k}</td><td>${v || '&nbsp;'}</td></tr>`).join('')}</table>
    </div>
  </div>
  <div class="parties">${party(L.seller, doc.seller)}${party(L.buyer, doc.buyer)}</div>
  <table class="items">
    <thead><tr>
      <th class="c" style="width:26px">${L.no}</th><th>${L.item}</th><th class="r" style="width:54px">${L.qty}</th><th style="width:48px">${L.unit}</th>
      <th class="r" style="width:82px">${L.price}${cur ? ` (${esc(cur)})` : ''}</th><th class="r" style="width:44px">${L.discount}</th><th class="r" style="width:44px">${L.vat}</th>
      <th class="r" style="width:92px">${L.amount}${cur ? ` (${esc(cur)})` : ''}</th>
    </tr></thead>
    <tbody>${rows}${blankRows}</tbody>
  </table>
  <div class="bottom">
    <table class="terms">${terms
      .map(([k, v]) => (blank ? `<tr class="blank"><td>${k}</td><td></td></tr>` : `<tr><td>${k}</td><td>${text(v)}</td></tr>`))
      .join('')}</table>
    <table class="totals">${totals}</table>
  </div>
  <div class="sign"><div>${L.signature}</div></div>
  <div class="note">${L.disclaimer}</div>
</body>
</html>`
}
