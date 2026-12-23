// Instagram görsellerini ve Reels videosunu sunucuda üretir (Chromium + ffmpeg).
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { BrowserContext } from 'playwright'
import { getBrowser } from '@/lib/pdf-browser'
import type { CarouselSpec, ReelSpec } from './spec'
import { carouselSlides, reelCover, reelScenes } from './templates'

const FPS = 30
export const MUSIC_TRACKS = ['sabah', 'odak', 'ferah', 'akis'] as const

const allowed = (url: string) =>
  url === 'about:blank' || url.startsWith('data:') || /^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(url)

async function withPage<T>(
  size: { width: number; height: number },
  js: boolean,
  fn: (page: Awaited<ReturnType<BrowserContext['newPage']>>) => Promise<T>,
): Promise<T> {
  const browser = await getBrowser()
  const context = await browser.newContext({ viewport: size, deviceScaleFactor: 1, javaScriptEnabled: js })
  try {
    // Şablonlar yalnızca Google Fonts'a bağlanabilir.
    await context.route('**/*', (route) => (allowed(route.request().url()) ? route.continue() : route.abort('blockedbyclient')))
    const page = await context.newPage()
    return await fn(page)
  } finally {
    await context.close().catch(() => {})
  }
}

async function shot(html: string, width: number, height: number): Promise<Buffer> {
  return withPage({ width, height }, false, async (page) => {
    await page.setContent(html, { waitUntil: 'networkidle', timeout: 30_000 })
    await page.evaluate(() => document.fonts.ready)
    // Instagram API yalnızca JPEG kabul eder.
    return page.screenshot({ type: 'jpeg', quality: 92 })
  })
}

export async function renderCarousel(spec: CarouselSpec, accent: string): Promise<Buffer[]> {
  const out: Buffer[] = []
  for (const html of carouselSlides(spec, accent)) out.push(await shot(html, 1080, 1350))
  return out
}

export function renderReelCover(spec: ReelSpec, accent: string): Promise<Buffer> {
  return shot(reelCover(spec, accent), 1080, 1920)
}

function musicPath(name?: string) {
  const pick = MUSIC_TRACKS.includes(name as (typeof MUSIC_TRACKS)[number])
    ? name
    : MUSIC_TRACKS[Math.floor(Math.random() * MUSIC_TRACKS.length)]
  const p = join(process.cwd(), 'assets', 'ig-music', `${pick}.m4a`)
  return existsSync(p) ? p : null
}

export async function renderReelVideo(spec: ReelSpec, accent: string): Promise<{ video: Buffer; seconds: number }> {
  const { html, timeline } = reelScenes(spec, accent)
  const frames = Math.ceil(timeline.total * FPS)
  const music = musicPath(spec.music)

  const args = ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', 'pipe:0']
  if (music) args.push('-stream_loop', '-1', '-i', music)
  args.push(
    '-t', String(timeline.total),
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', String(FPS),
    '-movflags', '+faststart',
  )
  if (music) {
    const fadeOut = Math.max(0, timeline.total - 2)
    args.push('-af', `volume=0.75,afade=t=in:d=0.8,afade=t=out:st=${fadeOut}:d=2`, '-c:a', 'aac', '-b:a', '128k', '-ar', '48000', '-ac', '2')
  }
  // MP4 başlığı (moov) dosyanın başına taşınabilsin diye geçici dosyaya yazılır.
  const dir = await mkdtemp(join(tmpdir(), 'ig-reel-'))
  const outFile = join(dir, 'reel.mp4')
  args.push(outFile)

  const ff = spawn('ffmpeg', args, { stdio: ['pipe', 'ignore', 'pipe'] })
  let stderr = ''
  ff.stderr.on('data', (c: Buffer) => (stderr += c.toString()))
  const done = new Promise<void>((resolve, reject) => {
    ff.on('error', reject)
    ff.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg ${code}: ${stderr.slice(0, 400)}`))))
  })
  done.catch(() => {}) // hata aşağıda ele alınır

  try {
    await withPage({ width: 1080, height: 1920 }, true, async (page) => {
      await page.setContent(html, { waitUntil: 'networkidle', timeout: 30_000 })
      await page.evaluate(() => document.fonts.ready)
      for (let f = 0; f < frames; f++) {
        await page.evaluate((t) => (window as unknown as { seek: (t: number) => void }).seek(t), f / FPS)
        const jpg = await page.screenshot({ type: 'jpeg', quality: 88 })
        if (!ff.stdin.write(jpg)) await new Promise((r) => ff.stdin.once('drain', r))
      }
    })
  } catch (err) {
    ff.kill('SIGKILL')
    await rm(dir, { recursive: true, force: true })
    throw err
  }
  ff.stdin.end()
  try {
    await done
    return { video: await readFile(outFile), seconds: timeline.total }
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}
