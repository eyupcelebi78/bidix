'use client'

import { useCallback, useEffect, useId, useRef, useState, type DragEvent } from 'react'
import Link from 'next/link'
import { ArrowDown, ArrowRight, ArrowUp, CheckCircle2, FileText, GripVertical, Loader2, ShieldCheck, Trash2, Upload, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { track } from '@/components/site-tracker'
import { formatBytes, hasPdfHeader, loadErrorText, MAX_FILES, MAX_TOTAL_BYTES, precheck } from '@/lib/tools/pdf-validate'

type Item = { id: string; name: string; size: number; pages: number; bytes: ArrayBuffer }
type Problem = { id: string; name: string; text: string }

// pdf-lib yalnızca bu sayfada ve ilk dosya eklendiğinde yüklenir.
const loadPdfLib = () => import('pdf-lib')

let seq = 0
const newId = () => `f${Date.now().toString(36)}${(seq++).toString(36)}`

export function PdfMerger() {
  const inputId = useId()
  const [items, setItems] = useState<Item[]>([])
  const [problems, setProblems] = useState<Problem[]>([])
  const [reading, setReading] = useState(0)
  const [merging, setMerging] = useState(false)
  const [done, setDone] = useState<{ pages: number; size: number } | null>(null)
  const [over, setOver] = useState(false)
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [announce, setAnnounce] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const itemsRef = useRef<Item[]>([])
  useEffect(() => {
    itemsRef.current = items
  }, [items])

  const addFiles = useCallback(async (list: FileList | File[]) => {
    const files = Array.from(list)
    if (!files.length) return
    setDone(null)
    const found: Problem[] = []
    let count = itemsRef.current.length
    let total = itemsRef.current.reduce((s, i) => s + i.size, 0)
    const accepted: File[] = []
    for (const f of files) {
      const err = precheck(f, count, total)
      if (err) found.push({ id: newId(), name: f.name, text: err })
      else {
        accepted.push(f)
        count++
        total += f.size
      }
    }
    if (accepted.length) {
      setReading((n) => n + accepted.length)
      const { PDFDocument } = await loadPdfLib()
      for (const f of accepted) {
        try {
          const bytes = await f.arrayBuffer()
          if (!hasPdfHeader(new Uint8Array(bytes))) {
            found.push({ id: newId(), name: f.name, text: 'PDF dosyası değil ya da bozuk (PDF imzası bulunamadı).' })
            continue
          }
          const doc = await PDFDocument.load(bytes, { updateMetadata: false })
          const pages = doc.getPageCount()
          if (pages === 0) {
            found.push({ id: newId(), name: f.name, text: 'PDF içinde sayfa yok.' })
            continue
          }
          setItems((prev) => [...prev, { id: newId(), name: f.name, size: f.size, pages, bytes }])
        } catch (e) {
          found.push({ id: newId(), name: f.name, text: loadErrorText(e) })
        } finally {
          setReading((n) => n - 1)
        }
      }
    }
    if (found.length) setProblems((prev) => [...prev, ...found])
  }, [])

  const move = (from: number, to: number) => {
    setItems((prev) => {
      if (to < 0 || to >= prev.length || from === to) return prev
      const next = [...prev]
      const [it] = next.splice(from, 1)
      next.splice(to, 0, it)
      setAnnounce(`${it.name} ${to + 1}. sıraya taşındı.`)
      return next
    })
    setDone(null)
  }

  const remove = (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id))
    setDone(null)
  }

  const merge = async () => {
    if (items.length < 2 || merging) return
    setMerging(true)
    setDone(null)
    try {
      const { PDFDocument } = await loadPdfLib()
      const out = await PDFDocument.create()
      for (const it of items) {
        const src = await PDFDocument.load(it.bytes, { updateMetadata: false })
        const pages = await out.copyPages(src, src.getPageIndices())
        pages.forEach((p) => out.addPage(p))
      }
      const data = await out.save()
      const blob = new Blob([data as BlobPart], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'birlestirilmis.pdf'
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
      setDone({ pages: out.getPageCount(), size: blob.size })
      setAnnounce('Birleştirme tamamlandı, birlestirilmis.pdf indirildi.')
      track('tool_pdf_merge')
    } catch (e) {
      setProblems((prev) => [...prev, { id: newId(), name: 'Birleştirme', text: loadErrorText(e) }])
    } finally {
      setMerging(false)
    }
  }

  const onDropZone = (e: DragEvent) => {
    e.preventDefault()
    setOver(false)
    if (e.dataTransfer.files?.length) addFiles(e.dataTransfer.files)
  }

  const totalPages = items.reduce((s, i) => s + i.pages, 0)
  const totalSize = items.reduce((s, i) => s + i.size, 0)

  return (
    <div className="rounded-2xl border bg-card p-4 sm:p-6">
      <div
        onDragOver={(e) => {
          e.preventDefault()
          if (dragIndex === null) setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => dragIndex === null && onDropZone(e)}
        className={cn(
          'flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors',
          over ? 'border-emerald-600 bg-emerald-500/5' : 'border-border',
        )}
      >
        <Upload className="size-7 text-muted-foreground" aria-hidden />
        <div>
          <p className="font-medium">PDF dosyalarını buraya sürükle</p>
          <p className="mt-1 text-sm text-muted-foreground">ya da</p>
        </div>
        <label
          htmlFor={inputId}
          className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full bg-foreground px-5 text-sm font-medium text-background hover:opacity-90 focus-within:ring-2 focus-within:ring-emerald-600 focus-within:ring-offset-2"
        >
          <FileText className="size-4" aria-hidden /> PDF seç
          <input
            ref={inputRef}
            id={inputId}
            type="file"
            accept="application/pdf,.pdf"
            multiple
            className="sr-only"
            onChange={(e) => {
              if (e.target.files) addFiles(e.target.files)
              e.target.value = ''
            }}
          />
        </label>
        <p className="text-xs text-muted-foreground">
          En fazla {MAX_FILES} dosya, toplam {formatBytes(MAX_TOTAL_BYTES)}
        </p>
      </div>

      <p className="mt-3 flex items-center gap-1.5 text-sm text-emerald-700 dark:text-emerald-400">
        <ShieldCheck className="size-4 shrink-0" aria-hidden />
        Dosyaların cihazından çıkmaz: birleştirme tamamen tarayıcında yapılır.
      </p>

      {problems.length > 0 && (
        <ul className="mt-4 space-y-2" aria-live="polite">
          {problems.map((p) => (
            <li key={p.id} className="flex items-start gap-2 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-700 dark:text-red-400">
              <span className="min-w-0 flex-1">
                <b className="break-all font-medium">{p.name}:</b> {p.text}
              </span>
              <button
                type="button"
                onClick={() => setProblems((prev) => prev.filter((x) => x.id !== p.id))}
                className="shrink-0 rounded p-0.5 hover:bg-red-500/10"
                aria-label="Uyarıyı kapat"
              >
                <X className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {(items.length > 0 || reading > 0) && (
        <div className="mt-5">
          <div className="flex items-baseline justify-between gap-2 text-sm">
            <h2 className="font-medium">Birleştirme sırası</h2>
            <span className="text-muted-foreground">
              {items.length} dosya · {totalPages} sayfa · {formatBytes(totalSize)}
            </span>
          </div>
          <ol className="mt-2 space-y-2">
            {items.map((it, i) => (
              <li
                key={it.id}
                draggable
                onDragStart={(e) => {
                  setDragIndex(i)
                  e.dataTransfer.effectAllowed = 'move'
                }}
                onDragEnd={() => setDragIndex(null)}
                onDragOver={(e) => {
                  e.preventDefault()
                  if (dragIndex !== null && dragIndex !== i) {
                    move(dragIndex, i)
                    setDragIndex(i)
                  }
                }}
                onDrop={(e) => e.preventDefault()}
                className={cn(
                  'flex items-center gap-2 rounded-xl border bg-background p-2 pr-1 sm:gap-3 sm:p-3',
                  dragIndex === i && 'opacity-60 ring-2 ring-emerald-600',
                )}
              >
                <GripVertical className="hidden size-4 shrink-0 cursor-grab text-muted-foreground sm:block" aria-hidden />
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold tabular-nums">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium" title={it.name}>{it.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {it.pages} sayfa · {formatBytes(it.size)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center">
                  <button
                    type="button"
                    onClick={() => move(i, i - 1)}
                    disabled={i === 0}
                    className="inline-flex size-9 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"
                    aria-label={`${it.name} dosyasını yukarı taşı`}
                  >
                    <ArrowUp className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(i, i + 1)}
                    disabled={i === items.length - 1}
                    className="inline-flex size-9 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"
                    aria-label={`${it.name} dosyasını aşağı taşı`}
                  >
                    <ArrowDown className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(it.id)}
                    className="inline-flex size-9 items-center justify-center rounded-full text-muted-foreground hover:bg-red-500/10 hover:text-red-600"
                    aria-label={`${it.name} dosyasını kaldır`}
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </li>
            ))}
            {reading > 0 && (
              <li className="flex items-center gap-2 rounded-xl border border-dashed p-3 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" aria-hidden /> Dosyalar okunuyor…
              </li>
            )}
          </ol>
        </div>
      )}

      <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center">
        <button
          type="button"
          onClick={merge}
          disabled={items.length < 2 || merging || reading > 0}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-emerald-700 px-6 font-medium text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {merging ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
          {merging ? 'Birleştiriliyor…' : 'Birleştir ve indir'}
        </button>
        {items.length < 2 && (
          <span className="text-sm text-muted-foreground">
            {items.length === 0 ? 'Birleştirmek için en az 2 PDF ekle.' : 'Bir PDF daha ekle.'}
          </span>
        )}
      </div>

      {done && (
        <div className="mt-5 rounded-xl border border-emerald-600/30 bg-emerald-500/5 p-4">
          <p className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="size-5 text-emerald-700 dark:text-emerald-400" aria-hidden />
            birlestirilmis.pdf indirildi
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {done.pages} sayfa · {formatBytes(done.size)}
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

      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
    </div>
  )
}
