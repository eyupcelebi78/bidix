'use client'

import { useId, useMemo, useState, type DragEvent } from 'react'
import Link from 'next/link'
import { ArrowRight, CheckCircle2, FileText, Loader2, ShieldCheck, Upload, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { track } from '@/components/site-tracker'
import { formatBytes, hasPdfHeader, loadErrorText, MAX_FILE_BYTES, precheck } from '@/lib/tools/pdf-validate'
import { formatRange, parseRange } from '@/lib/tools/page-range'
import { makeZip } from '@/lib/tools/zip'

// pdf-lib yalnızca bu sayfada ve dosya seçildiğinde yüklenir.
const loadPdfLib = () => import('pdf-lib')

type Doc = { name: string; size: number; pages: number; bytes: ArrayBuffer }
type Mode = 'extract' | 'delete' | 'each'

const MODES: { id: Mode; label: string; hint: string }[] = [
  { id: 'extract', label: 'Seçili sayfaları ayıkla', hint: 'Seçtiğin sayfalar tek bir PDF olur.' },
  { id: 'delete', label: 'Seçili sayfaları sil', hint: 'Seçtiğin sayfalar çıkarılır, kalanlar tek PDF olur.' },
  { id: 'each', label: 'Her sayfayı ayrı PDF yap', hint: 'Seçtiğin her sayfa ayrı bir PDF olur, hepsi tek ZIP dosyasında iner.' },
]

const CHIP_LIMIT = 400

function download(data: Uint8Array, name: string, type: string) {
  const url = URL.createObjectURL(new Blob([data as BlobPart], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

export function PdfSplitter() {
  const inputId = useId()
  const rangeId = useId()
  const [doc, setDoc] = useState<Doc | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [working, setWorking] = useState(false)
  const [over, setOver] = useState(false)
  const [rangeText, setRangeText] = useState('')
  const [mode, setMode] = useState<Mode>('extract')
  const [done, setDone] = useState<string | null>(null)

  const parsed = useMemo(() => (doc ? parseRange(rangeText, doc.pages) : { pages: [], error: null }), [rangeText, doc])
  const selected = useMemo(() => new Set(parsed.pages), [parsed.pages])

  const open = async (files: FileList | File[]) => {
    const f = Array.from(files)[0]
    if (!f) return
    setError(null)
    setDone(null)
    const pre = precheck(f, 0, 0)
    if (pre) return setError(`${f.name}: ${pre}`)
    setLoading(true)
    try {
      const bytes = await f.arrayBuffer()
      if (!hasPdfHeader(new Uint8Array(bytes))) throw Object.assign(new Error('not pdf'), { notPdf: true })
      const { PDFDocument } = await loadPdfLib()
      const pdf = await PDFDocument.load(bytes, { updateMetadata: false })
      const pages = pdf.getPageCount()
      if (pages === 0) throw new Error('empty')
      setDoc({ name: f.name, size: f.size, pages, bytes })
      setRangeText('')
      setMode('extract')
    } catch (e) {
      setError(
        `${f.name}: ${(e as { notPdf?: boolean }).notPdf ? 'PDF dosyası değil ya da bozuk (PDF imzası bulunamadı).' : (e as Error).message === 'empty' ? 'PDF içinde sayfa yok.' : loadErrorText(e)}`,
      )
    } finally {
      setLoading(false)
    }
  }

  const setPages = (pages: number[]) => {
    setRangeText(formatRange(pages))
    setDone(null)
  }
  const toggle = (n: number) => setPages(selected.has(n) ? parsed.pages.filter((p) => p !== n) : [...parsed.pages, n])

  const remaining = doc ? doc.pages - parsed.pages.length : 0
  const problem =
    parsed.error ??
    (parsed.pages.length === 0
      ? null
      : mode === 'delete' && remaining === 0
        ? 'Tüm sayfaları silemezsin; en az bir sayfa kalmalı.'
        : null)
  const canRun = !!doc && parsed.pages.length > 0 && !problem && !working

  const baseName = doc ? doc.name.replace(/\.pdf$/i, '').slice(0, 60) || 'belge' : 'belge'

  const run = async () => {
    if (!doc || !canRun) return
    setWorking(true)
    setDone(null)
    try {
      const { PDFDocument } = await loadPdfLib()
      const src = await PDFDocument.load(doc.bytes, { updateMetadata: false })
      const idx = parsed.pages.map((p) => p - 1)
      if (mode === 'each') {
        const files: { name: string; data: Uint8Array }[] = []
        const width = String(doc.pages).length
        for (const i of idx) {
          const out = await PDFDocument.create()
          const [pg] = await out.copyPages(src, [i])
          out.addPage(pg)
          files.push({ name: `${baseName}-sayfa-${String(i + 1).padStart(width, '0')}.pdf`, data: await out.save() })
        }
        if (files.length === 1) download(files[0].data, files[0].name, 'application/pdf')
        else download(makeZip(files), `${baseName}-sayfalar.zip`, 'application/zip')
        setDone(files.length === 1 ? `${files[0].name} indirildi` : `${files.length} PDF, ${baseName}-sayfalar.zip içinde indirildi`)
      } else {
        const keep = mode === 'extract' ? idx : src.getPageIndices().filter((i) => !selected.has(i + 1))
        const out = await PDFDocument.create()
        const pages = await out.copyPages(src, keep)
        pages.forEach((p) => out.addPage(p))
        const name = mode === 'extract' ? `${baseName}-ayiklanan.pdf` : `${baseName}-duzenlenmis.pdf`
        download(await out.save(), name, 'application/pdf')
        setDone(`${name} indirildi (${keep.length} sayfa)`)
      }
      track('tool_pdf_split')
    } catch (e) {
      setError(loadErrorText(e))
    } finally {
      setWorking(false)
    }
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setOver(false)
    if (e.dataTransfer.files?.length) open(e.dataTransfer.files)
  }

  const quick = doc
    ? [
        { label: 'Tümü', pages: Array.from({ length: doc.pages }, (_, i) => i + 1) },
        { label: 'Tek sayfalar', pages: Array.from({ length: doc.pages }, (_, i) => i + 1).filter((n) => n % 2 === 1) },
        { label: 'Çift sayfalar', pages: Array.from({ length: doc.pages }, (_, i) => i + 1).filter((n) => n % 2 === 0) },
        { label: 'Temizle', pages: [] },
      ]
    : []

  return (
    <div className="rounded-2xl border bg-card p-4 sm:p-6">
      {!doc ? (
        <div
          onDragOver={(e) => {
            e.preventDefault()
            setOver(true)
          }}
          onDragLeave={() => setOver(false)}
          onDrop={onDrop}
          className={cn(
            'flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors',
            over ? 'border-emerald-600 bg-emerald-500/5' : 'border-border',
          )}
        >
          {loading ? <Loader2 className="size-7 animate-spin text-muted-foreground" aria-hidden /> : <Upload className="size-7 text-muted-foreground" aria-hidden />}
          <div>
            <p className="font-medium">{loading ? 'PDF okunuyor…' : 'Ayırmak istediğin PDF dosyasını buraya sürükle'}</p>
            {!loading && <p className="mt-1 text-sm text-muted-foreground">ya da</p>}
          </div>
          <label
            htmlFor={inputId}
            className={cn(
              'inline-flex h-10 cursor-pointer items-center gap-2 rounded-full bg-foreground px-5 text-sm font-medium text-background hover:opacity-90 focus-within:ring-2 focus-within:ring-emerald-600 focus-within:ring-offset-2',
              loading && 'pointer-events-none opacity-60',
            )}
          >
            <FileText className="size-4" aria-hidden /> PDF seç
            <input
              id={inputId}
              type="file"
              accept="application/pdf,.pdf"
              className="sr-only"
              disabled={loading}
              onChange={(e) => {
                if (e.target.files) open(e.target.files)
                e.target.value = ''
              }}
            />
          </label>
          <p className="text-xs text-muted-foreground">Tek dosya, en fazla {formatBytes(MAX_FILE_BYTES)}</p>
        </div>
      ) : (
        <div className="flex items-center gap-3 rounded-xl border bg-background p-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
            <FileText className="size-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium" title={doc.name}>{doc.name}</p>
            <p className="whitespace-nowrap text-xs text-muted-foreground">
              {doc.pages} sayfa · {formatBytes(doc.size)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setDoc(null)
              setRangeText('')
              setDone(null)
              setError(null)
            }}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm font-medium hover:bg-muted"
          >
            <X className="size-4" aria-hidden /> Değiştir
          </button>
        </div>
      )}

      <p className="mt-3 flex items-center gap-1.5 text-sm text-emerald-700 dark:text-emerald-400">
        <ShieldCheck className="size-4 shrink-0" aria-hidden />
        Dosyan cihazından çıkmaz: ayırma tamamen tarayıcında yapılır.
      </p>

      {error && (
        <p role="alert" className="mt-4 flex items-start gap-2 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-700 dark:text-red-400">
          <span className="min-w-0 flex-1 break-words">{error}</span>
          <button type="button" onClick={() => setError(null)} className="shrink-0 rounded p-0.5 hover:bg-red-500/10" aria-label="Uyarıyı kapat">
            <X className="size-4" />
          </button>
        </p>
      )}

      {doc && (
        <div className="mt-5 space-y-5">
          <fieldset>
            <legend className="text-sm font-medium">Ne yapmak istiyorsun?</legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {MODES.map((m) => (
                <label
                  key={m.id}
                  className={cn(
                    'flex cursor-pointer gap-2.5 rounded-xl border p-3 text-sm transition-colors focus-within:ring-2 focus-within:ring-emerald-600',
                    mode === m.id ? 'border-emerald-600 bg-emerald-500/5' : 'hover:bg-muted',
                  )}
                >
                  <input
                    type="radio"
                    name="pdf-split-mode"
                    value={m.id}
                    checked={mode === m.id}
                    onChange={() => {
                      setMode(m.id)
                      setDone(null)
                    }}
                    className="mt-0.5 size-4 accent-emerald-700"
                  />
                  <span>
                    <span className="block font-medium">{m.label}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">{m.hint}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="space-y-1.5">
            <label htmlFor={rangeId} className="block text-sm font-medium">
              Sayfalar
            </label>
            <input
              id={rangeId}
              type="text"
              inputMode="numeric"
              autoComplete="off"
              value={rangeText}
              onChange={(e) => {
                setRangeText(e.target.value)
                setDone(null)
              }}
              placeholder="Örn. 1-3, 5, 8-"
              aria-invalid={!!parsed.error || undefined}
              aria-describedby={`${rangeId}-help`}
              className={cn(
                'h-11 w-full rounded-lg border bg-background px-3 text-base outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20',
                parsed.error && 'border-red-500 focus:border-red-500 focus:ring-red-500/20',
              )}
            />
            <p id={`${rangeId}-help`} className={cn('text-xs', parsed.error ? 'text-red-600 dark:text-red-400' : 'text-muted-foreground')}>
              {parsed.error ?? 'Aralık için tire, ayırmak için virgül kullan. “8-” 8. sayfadan sona kadar demek. Aşağıdan sayfalara dokunarak da seçebilirsin.'}
            </p>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm">
                <b className="tabular-nums">{parsed.pages.length}</b> / {doc.pages} sayfa seçili
                {mode === 'delete' && parsed.pages.length > 0 && <span className="text-muted-foreground"> · {remaining} sayfa kalacak</span>}
              </p>
              <div className="flex flex-wrap gap-1">
                {quick.map((q) => (
                  <button
                    key={q.label}
                    type="button"
                    onClick={() => setPages(q.pages)}
                    className="rounded-full border px-3 py-1 text-xs font-medium hover:bg-muted"
                  >
                    {q.label}
                  </button>
                ))}
              </div>
            </div>
            {doc.pages <= CHIP_LIMIT && (
              <div role="group" aria-label="Sayfa seçimi" className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-1.5">
                {Array.from({ length: doc.pages }, (_, i) => i + 1).map((n) => {
                  const on = selected.has(n)
                  return (
                    <button
                      key={n}
                      type="button"
                      aria-pressed={on}
                      aria-label={`${n}. sayfa`}
                      onClick={() => toggle(n)}
                      className={cn(
                        'h-11 rounded-lg border text-sm font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600',
                        on
                          ? mode === 'delete'
                            ? 'border-red-500 bg-red-500/10 text-red-700 line-through dark:text-red-400'
                            : 'border-emerald-600 bg-emerald-700 text-white'
                          : 'hover:bg-muted',
                      )}
                    >
                      {n}
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {problem && !parsed.error && <p className="text-sm text-red-600 dark:text-red-400">{problem}</p>}

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={run}
              disabled={!canRun}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-emerald-700 px-6 font-medium text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {working && <Loader2 className="size-4 animate-spin" aria-hidden />}
              {working ? 'Hazırlanıyor…' : mode === 'each' ? 'Ayır ve indir' : mode === 'delete' ? 'Sil ve indir' : 'Ayıkla ve indir'}
            </button>
            {parsed.pages.length === 0 && <span className="text-sm text-muted-foreground">Önce sayfa seç.</span>}
          </div>
        </div>
      )}

      {done && (
        <div className="mt-5 rounded-xl border border-emerald-600/30 bg-emerald-500/5 p-4" aria-live="polite">
          <p className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="size-5 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden />
            <span className="break-all">{done}</span>
          </p>
          <Link
            href="/?teklif=1"
            data-track="cta_tool_quote"
            className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:underline dark:text-emerald-400"
          >
            Teklifini de Bidix&apos;te hazırla <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      )}
    </div>
  )
}
