'use client'

import { useMemo, useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { ArrowLeft, CheckCircle2, AlertTriangle, XCircle, ExternalLink, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Markdown } from '@/components/markdown'
import { saveContentPage, deleteContentPage, type ContentInput } from '@/app/(dashboard)/icerik/actions'
import {
  analyzeContent,
  contentPath,
  effectiveDescription,
  slugify,
  wordCount,
  type ContentPage,
} from '@/lib/content-pages'

const field = 'border-border bg-muted text-foreground placeholder:text-muted-foreground'

const STARTER = `Bu bölümde konuya kısa bir giriş yap: okur bu sayfada ne öğrenecek?

## Birinci alt başlık

Açıklama, örnekler ve ipuçları. Gerekirse liste kullan:

- Birinci madde
- İkinci madde

## İkinci alt başlık

| Kalem | Adet | Birim fiyat |
|---|---|---|
| Örnek ürün | 2 | 1.500 ₺ |

Teklifini hemen hazırlamak için [Bidix teklif aracını](/) kullanabilirsin.
`

function Counter({ value, min, max }: { value: number; min?: number; max: number }) {
  const bad = value > max || (min !== undefined && value > 0 && value < min)
  return <span className={bad ? 'text-amber-700 dark:text-amber-400' : 'text-muted-foreground'}>{value}/{min ? `${min}–` : ''}{max}</span>
}

export function ContentEditor({ initial }: { initial: ContentPage | null }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [id, setId] = useState<string | null>(initial?.id ?? null)
  const [slugTouched, setSlugTouched] = useState(!!initial)
  const [tab, setTab] = useState<'write' | 'preview'>('write')
  const [f, setF] = useState({
    title: initial?.title ?? '',
    slug: initial?.slug ?? '',
    seo_title: initial?.seo_title ?? '',
    meta_description: initial?.meta_description ?? '',
    excerpt: initial?.excerpt ?? '',
    body: initial?.body ?? STARTER,
    cover_image_url: initial?.cover_image_url ?? '',
    author_name: initial?.author_name ?? 'Bidix Ekibi',
    noindex: initial?.noindex ?? false,
  })
  const [status, setStatus] = useState<'draft' | 'published'>(initial?.status ?? 'draft')

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) =>
    setF((prev) => {
      const next = { ...prev, [k]: v }
      if (k === 'title' && !slugTouched) next.slug = slugify(v as string)
      return next
    })

  const checks = useMemo(() => analyzeContent(f), [f])
  const words = useMemo(() => wordCount(f.body), [f.body])
  const errors = checks.filter((c) => c.level === 'error').length
  const snippetTitle = (f.seo_title || f.title || 'Sayfa başlığı').trim()
  const snippetDesc = effectiveDescription({ meta_description: f.meta_description, excerpt: f.excerpt, body: f.body })

  const save = (nextStatus: 'draft' | 'published') => {
    if (nextStatus === 'published' && errors > 0) {
      toast.error('Yayınlamadan önce kırmızı işaretli sorunları düzelt.')
      return
    }
    const payload: ContentInput = { ...f, id, status: nextStatus }
    startTransition(async () => {
      const res = await saveContentPage(payload)
      if (!res.ok) {
        toast.error(res.error)
        return
      }
      setStatus(nextStatus)
      setSlugTouched(true)
      toast.success(nextStatus === 'published' ? 'Yayınlandı. Sayfa hemen güncellendi.' : 'Taslak kaydedildi.')
      if (!id) {
        setId(res.id)
        router.replace(`/icerik/${res.id}`)
      } else {
        router.refresh()
      }
    })
  }

  const remove = () => {
    if (!id || !confirm('Bu sayfa kalıcı olarak silinsin mi?')) return
    startTransition(async () => {
      const res = await deleteContentPage(id)
      if (!res.ok) return void toast.error(res.error ?? 'Silinemedi.')
      toast.success('Sayfa silindi.')
      router.push('/icerik')
      router.refresh()
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link href="/icerik" className="text-muted-foreground hover:text-foreground" aria-label="Listeye dön">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <h1 className="text-2xl font-bold text-foreground">{initial ? 'Sayfayı düzenle' : 'Yeni sayfa'}</h1>
          <span
            className={
              status === 'published'
                ? 'rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs text-emerald-700 dark:text-emerald-400'
                : 'rounded-full bg-muted px-2.5 py-1 text-xs text-foreground'
            }
          >
            {status === 'published' ? 'Yayında' : 'Taslak'}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {id && status === 'published' && (
            <Button asChild variant="outline" className="border-border">
              <a href={contentPath(f.slug)} target="_blank" rel="noreferrer">
                <ExternalLink className="mr-2 h-4 w-4" /> Sayfayı aç
              </a>
            </Button>
          )}
          {status === 'published' ? (
            <>
              <Button variant="outline" className="border-border" disabled={pending} onClick={() => save('draft')}>
                Yayından kaldır
              </Button>
              <Button className="bg-emerald-700 text-white" disabled={pending} onClick={() => save('published')}>
                Güncelle
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" className="border-border" disabled={pending} onClick={() => save('draft')}>
                Taslak kaydet
              </Button>
              <Button className="bg-emerald-700 text-white" disabled={pending} onClick={() => save('published')}>
                Yayınla
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        {/* Sol: içerik */}
        <div className="space-y-5 rounded-xl border border-border bg-card p-5">
          <div className="space-y-2">
            <Label htmlFor="title" className="text-foreground">Sayfa başlığı (H1)</Label>
            <Input id="title" value={f.title} onChange={(e) => set('title', e.target.value)} className={field} placeholder="Örn. Teklif formu nasıl hazırlanır? Örnekli rehber" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="slug" className="text-foreground">Adres</Label>
            <div className="flex min-w-0 items-center rounded-md border border-border bg-muted pl-3 text-sm text-muted-foreground">
              <span className="hidden shrink-0 sm:inline">www.bidix.app</span>
              <span className="shrink-0">/rehber/</span>
              <input
                id="slug"
                value={f.slug}
                onChange={(e) => {
                  setSlugTouched(true)
                  set('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))
                }}
                className="h-9 min-w-0 flex-1 bg-transparent pr-3 text-foreground outline-none"
              />
            </div>
            {initial?.status === 'published' && f.slug !== initial.slug && (
              <p className="text-xs text-amber-700 dark:text-amber-400">Yayındaki sayfanın adresini değiştirirsen eski link çalışmaz; Google’daki sırası sıfırlanabilir.</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="excerpt" className="flex justify-between text-foreground">
              Özet (başlığın altında görünür) <Counter value={f.excerpt.length} max={300} />
            </Label>
            <Textarea id="excerpt" rows={2} value={f.excerpt} onChange={(e) => set('excerpt', e.target.value)} className={field} />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <div className="flex gap-1 rounded-lg bg-muted p-1 text-sm">
                {(['write', 'preview'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTab(t)}
                    className={`rounded-md px-3 py-1 ${tab === t ? 'bg-background text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                  >
                    {t === 'write' ? 'Yaz' : 'Önizleme'}
                  </button>
                ))}
              </div>
              <span className="text-xs text-muted-foreground">{words} kelime</span>
            </div>
            {tab === 'write' ? (
              <>
                <Textarea
                  value={f.body}
                  onChange={(e) => set('body', e.target.value)}
                  rows={26}
                  className={`${field} font-mono text-sm leading-6`}
                />
                <p className="mt-2 text-xs text-muted-foreground">
                  Yazım: <code>## Alt başlık</code> · <code>**kalın**</code> · <code>- liste</code> ·{' '}
                  <code>[link metni](/rehber/diger-sayfa)</code> · <code>![görsel açıklaması](https://…)</code> · tablolar desteklenir.
                </p>
              </>
            ) : (
              <div className="min-h-[400px] rounded-lg bg-white p-6 text-slate-900">
                <h1 className="text-3xl font-semibold tracking-tight">{f.title || 'Sayfa başlığı'}</h1>
                {f.excerpt && <p className="mt-3 text-lg text-muted-foreground">{f.excerpt}</p>}
                <Markdown>{f.body}</Markdown>
              </div>
            )}
          </div>
        </div>

        {/* Sağ: SEO */}
        <div className="space-y-5">
          <div className="space-y-4 rounded-xl border border-border bg-card p-5">
            <h2 className="font-semibold text-foreground">Google’da görünüm</h2>
            <div className="rounded-lg bg-white p-4">
              <div className="text-xs text-muted-foreground">www.bidix.app › rehber › {f.slug || '…'}</div>
              <div className="mt-1 line-clamp-1 text-lg leading-snug text-[#1a0dab]">{snippetTitle}</div>
              <div className="mt-1 line-clamp-2 text-sm text-slate-700">{snippetDesc || 'Açıklama…'}</div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="seo_title" className="flex justify-between text-foreground">
                Arama başlığı <Counter value={(f.seo_title || f.title).length} min={30} max={60} />
              </Label>
              <Input id="seo_title" value={f.seo_title} onChange={(e) => set('seo_title', e.target.value)} className={field} placeholder="Boşsa sayfa başlığı kullanılır" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="meta" className="flex justify-between text-foreground">
                Meta açıklama <Counter value={f.meta_description.length} min={120} max={160} />
              </Label>
              <Textarea id="meta" rows={3} value={f.meta_description} onChange={(e) => set('meta_description', e.target.value)} className={field} placeholder="Aramada başlığın altında görünen 1–2 cümle" />
            </div>
          </div>

          <div className="space-y-3 rounded-xl border border-border bg-card p-5">
            <h2 className="font-semibold text-foreground">SEO kontrolü</h2>
            <ul className="space-y-2 text-sm">
              {checks.map((c, i) => (
                <li key={i} className="flex gap-2">
                  {c.level === 'ok' ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                  ) : c.level === 'warn' ? (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                  )}
                  <span className="text-foreground">{c.label}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-4 rounded-xl border border-border bg-card p-5">
            <h2 className="font-semibold text-foreground">Diğer</h2>
            <div className="space-y-2">
              <Label htmlFor="author" className="text-foreground">Yazar</Label>
              <Input id="author" value={f.author_name} onChange={(e) => set('author_name', e.target.value)} className={field} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cover" className="text-foreground">Kapak görseli adresi (isteğe bağlı)</Label>
              <Input id="cover" value={f.cover_image_url} onChange={(e) => set('cover_image_url', e.target.value)} className={field} placeholder="https://…" />
            </div>
            <label className="flex items-start gap-2 text-sm text-foreground">
              <input type="checkbox" checked={f.noindex} onChange={(e) => set('noindex', e.target.checked)} className="mt-1" />
              <span>
                Google’da gösterme (noindex)
                <span className="block text-xs text-muted-foreground">Sayfa linkle açılır ama aramada çıkmaz ve site haritasına girmez.</span>
              </span>
            </label>
            {id && (
              <Button variant="ghost" onClick={remove} disabled={pending} className="w-full text-red-600 dark:text-red-400 hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400">
                <Trash2 className="mr-2 h-4 w-4" /> Sayfayı sil
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
