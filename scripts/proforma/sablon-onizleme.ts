/**
 * Bidix teklif şablonlarının önizleme görsellerini (WebP) ve örnek PDF'lerini üretir; /fiyat-teklifi-ornegi sayfasında gösterilir.
 * Çalıştırma:  npx vite-node scripts/proforma/sablon-onizleme.ts public/sablonlar/onizleme public/sablonlar/tasarim
 * Örnek firma ve müşteri temsilidir.
 */
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright'
import sharp from 'sharp'
import { generateTemplate, type QuoteData } from '../../src/lib/pdf-templates'
import { BUILTIN_TEMPLATES } from '../../src/lib/templates'

const items = [
  ['Kablo çekimi (NYM 3x2,5 mm²)', 'metre', 120, 38.5],
  ['Priz ve anahtar montajı', 'adet', 24, 185],
  ['Sigorta kutusu ve kaçak akım rölesi', 'adet', 1, 4250],
  ['Aydınlatma armatürü montajı', 'adet', 12, 240],
] as const
const lines = items.map(([product_name, product_unit, quantity, price]) => {
  const line_subtotal = quantity * price
  const line_vat = line_subtotal * 0.2
  return { product_name, product_brand: null, product_unit, quantity, unit_price_effective: price, vat_rate: 20, line_subtotal, line_vat, line_total: line_subtotal + line_vat }
})
const subtotal = lines.reduce((a, l) => a + l.line_subtotal, 0)
const vat = lines.reduce((a, l) => a + l.line_vat, 0)

const data: QuoteData = {
  quote: {
    id: 'onizleme',
    quote_no: 'TKL-2026-001',
    customer_name: 'Ayşe Yılmaz',
    customer_company: 'Örnek Mimarlık Ofisi',
    currency: 'TRY',
    subtotal,
    vat_total: vat,
    grand_total: subtotal + vat,
    created_at: '2026-12-24T09:00:00Z',
  },
  company: {
    title: 'Örnek Elektrik Ltd. Şti.',
    address: 'Atatürk Cad. No: 12, Kadıköy / İstanbul',
    tax_office: 'Kadıköy',
    tax_no: '1234567890',
    phone: '0216 000 00 00',
    email: 'teklif@ornek-elektrik.com',
    iban: 'TR00 0000 0000 0000 0000 0000 00',
    logo_url: null,
  },
  signature: null,
  items: lines,
}

const out = process.argv[2] ?? 'public/sablonlar/onizleme'
const pdfOut = process.argv[3] ?? 'public/sablonlar/tasarim'
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined })
const page = await browser.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 1 })
for (const t of BUILTIN_TEMPLATES) {
  await page.setContent(generateTemplate(t.key, data, 'https://www.bidix.app'), { waitUntil: 'networkidle' })
  const png = await page.screenshot({ fullPage: false })
  const webp = await sharp(png).resize({ width: 480 }).webp({ quality: 78 }).toBuffer()
  writeFileSync(join(out, `${t.key}.webp`), webp)
  const pdf = await page.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true })
  writeFileSync(join(pdfOut, `fiyat-teklifi-sablonu-${t.key}.pdf`), pdf)
  console.log(t.key, webp.length)
}
await browser.close()
