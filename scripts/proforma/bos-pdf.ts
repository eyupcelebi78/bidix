/**
 * Boş proforma fatura ve fiyat teklifi PDF'lerini (Türkçe / İngilizce) online formla aynı tasarımla üretir.
 * Çalıştırma:  npx vite-node scripts/proforma/bos-pdf.ts public/sablonlar
 */
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { emptyDoc } from '../../src/lib/proforma'
import { proformaHtml } from '../../src/lib/proforma/html'

const out = process.argv[2] ?? 'public/sablonlar'
// Yerelde farklı bir Chromium için: PLAYWRIGHT_CHROMIUM_PATH
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined })
const docs = [
  ['proforma', 'tr', 'proforma-fatura-ornegi'],
  ['proforma', 'en', 'proforma-invoice-template'],
  ['teklif', 'tr', 'fiyat-teklifi-ornegi'],
  ['teklif', 'en', 'price-quotation-template'],
] as const
for (const [kind, lang, file] of docs) {
  const page = await browser.newPage()
  await page.setContent(proformaHtml({ ...emptyDoc(), kind, lang }, { blankRows: 14 }), { waitUntil: 'networkidle' })
  writeFileSync(join(out, `${file}.pdf`), await page.pdf({ format: 'A4', printBackground: true }))
  await page.close()
}
await browser.close()
console.log('ok')
