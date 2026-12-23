import type { Browser } from 'playwright'

// Tek bir Chromium süreci açık tutulur ve tüm PDF istekleri onu paylaşır.
// Her istek için yeni tarayıcı açmak hem yavaş hem de (kapanmayan/zombi
// süreçler yüzünden) konteynerin süreç limitini doldurup Chromium'un
// açılışta SIGTRAP ile çökmesine yol açıyordu.
let browserPromise: Promise<Browser> | null = null

async function launch(): Promise<Browser> {
  const { chromium } = await import('playwright')
  const browser = await chromium.launch({
    // Yerel geliştirmede farklı bir Chromium kullanmak için (üretimde boş)
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
  })
  browser.on('disconnected', () => {
    browserPromise = null
  })
  return browser
}

export async function getBrowser(): Promise<Browser> {
  if (browserPromise) {
    const current = browserPromise
    try {
      const b = await current
      if (b.isConnected()) return b
    } catch {
      // önceki açılış başarısız olduysa yeniden dene
    }
    // Aynı anda bekleyen başka bir istek zaten yeni bir açılış başlattıysa onu paylaş
    if (browserPromise && browserPromise !== current) return getBrowser()
  }
  const p = launch()
  browserPromise = p
  try {
    return await p
  } catch (err) {
    if (browserPromise === p) browserPromise = null
    throw err
  }
}

type WaitUntil = 'load' | 'domcontentloaded' | 'networkidle'

// PDF sayfası yalnızca bu adreslere bağlanabilir. Şablonlara kullanıcı
// girdisi girdiği için sunucudaki Chromium'un iç ağa ya da başka yerlere
// istek atması (SSRF) engellenir.
const ALLOWED_HOSTS = new Set(
  ['fonts.googleapis.com', 'fonts.gstatic.com', hostOf(process.env.NEXT_PUBLIC_SUPABASE_URL)].filter(Boolean),
)

function hostOf(url?: string) {
  try {
    return url ? new URL(url).hostname : ''
  } catch {
    return ''
  }
}

function isAllowedRequest(url: string) {
  if (url.startsWith('data:') || url === 'about:blank') return true
  try {
    const u = new URL(url)
    return u.protocol === 'https:' && ALLOWED_HOSTS.has(u.hostname)
  } catch {
    return false
  }
}

export async function renderPdf(html: string, waitUntil: WaitUntil = 'load'): Promise<Buffer> {
  const browser = await getBrowser()
  // Şablonlar script kullanmaz; sayfa JS'i kapalı (bizim evaluate'imiz yine çalışır)
  const context = await browser.newContext({ javaScriptEnabled: false })
  try {
    await context.route('**/*', (route) =>
      isAllowedRequest(route.request().url()) ? route.continue() : route.abort('blockedbyclient'),
    )
    const page = await context.newPage()
    await page.setContent(html, { waitUntil, timeout: 30_000 })
    await page.evaluate(async () => {
      const images = Array.from(document.images)
      await Promise.all(
        images.map((img) => {
          if (img.complete) return Promise.resolve()
          return new Promise<void>((resolve) => {
            img.addEventListener('load', () => resolve(), { once: true })
            img.addEventListener('error', () => resolve(), { once: true })
          })
        }),
      )
    })
    return await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: { top: '0', right: '0', bottom: '0', left: '0' },
    })
  } finally {
    await context.close().catch(() => {})
  }
}
