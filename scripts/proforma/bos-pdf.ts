/**
 * Boş proforma fatura PDF'lerini (Türkçe / İngilizce) online formla aynı tasarımla üretir.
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
for (const [lang, file] of [['tr', 'proforma-fatura-ornegi'], ['en', 'proforma-invoice-template']] as const) {
  const page = await browser.newPage()
  await page.setContent(proformaHtml({ ...emptyDoc(), lang }, { blankRows: 14 }), { waitUntil: 'networkidle' })
  writeFileSync(join(out, `${file}.pdf`), await page.pdf({ format: 'A4', printBackground: true }))
  await page.close()
}
await browser.close()
console.log('ok')
