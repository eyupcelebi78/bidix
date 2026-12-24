'use client'

import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { track } from '@/components/site-tracker'

/** Hazır metin kutusu: metin sayfada düz yazı olarak durur, düğme panoya kopyalar. */
export function CopyText({ title, text, event }: { title: string; text: string; event: string }) {
  const [done, setDone] = useState(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = text
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      ta.remove()
    }
    setDone(true)
    track(event)
    setTimeout(() => setDone(false), 2000)
  }
  return (
    <div className="rounded-2xl border bg-card">
      <div className="flex items-center justify-between gap-3 border-b px-4 py-2.5">
        <h3 className="text-sm font-semibold">{title}</h3>
        <button
          type="button"
          onClick={copy}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm font-medium hover:bg-muted"
          aria-label={`${title} metnini kopyala`}
        >
          {done ? <Check className="size-4 text-emerald-700" aria-hidden /> : <Copy className="size-4" aria-hidden />}
          {done ? 'Kopyalandı' : 'Kopyala'}
        </button>
      </div>
      <p className="whitespace-pre-line px-4 py-3 text-sm leading-relaxed">{text}</p>
    </div>
  )
}
