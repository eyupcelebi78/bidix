'use client'

import { useMemo, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Check, ExternalLink, Film, Images, Loader2, RotateCcw, Sparkles, Trash2, Undo2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { deleteIgPost, renderIgPost, saveIgPost, setIgApproval } from './actions'

export type IgPostRow = {
  id: string
  kind: 'carousel' | 'reel' | 'image' | null
  media_type: 'CAROUSEL' | 'REELS' | 'IMAGE'
  guide_slug: string | null
  spec: Record<string, unknown> | null
  caption: string
  scheduled_at: string
  status: string
  media_url: string | null
  media_urls: string[] | null
  cover_url: string | null
  error: string | null
  published_at: string | null
  media_id: string | null
}

const STATUS: Record<string, { label: string; cls: string }> = {
  draft: { label: 'Onay bekliyor', cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-400' },
  approved: { label: 'Onaylandı · sırada', cls: 'bg-sky-500/15 text-sky-700 dark:text-sky-400' },
  creating: { label: 'Gönderiliyor', cls: 'bg-sky-500/15 text-sky-700 dark:text-sky-400' },
  processing: { label: 'Instagram işliyor', cls: 'bg-sky-500/15 text-sky-700 dark:text-sky-400' },
  publishing: { label: 'Yayınlanıyor', cls: 'bg-sky-500/15 text-sky-700 dark:text-sky-400' },
  published: { label: 'Yayında', cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400' },
  failed: { label: 'Hata', cls: 'bg-red-500/15 text-red-700 dark:text-red-400' },
}

const TABS = [
  { id: 'todo', label: 'Bekleyenler', match: (s: string) => s === 'draft' || s === 'failed' },
  { id: 'queue', label: 'Sırada', match: (s: string) => ['approved', 'creating', 'processing', 'publishing'].includes(s) },
  { id: 'done', label: 'Yayınlananlar', match: (s: string) => s === 'published' },
] as const

// <input type="datetime-local"> için Türkiye saatiyle değer
function toLocalInput(iso: string) {
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function IgBoard({ posts }: { posts: IgPostRow[] }) {
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('todo')
  const list = useMemo(() => {
    const t = TABS.find((x) => x.id === tab)!
    const rows = posts.filter((p) => t.match(p.status))
    return tab === 'done' ? rows : [...rows].sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at))
  }, [posts, tab])

  return (
    <div className="space-y-5">
      <div className="-mx-1 flex gap-1 overflow-x-auto px-1">
        {TABS.map((t) => {
          const n = posts.filter((p) => t.match(p.status)).length
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                'shrink-0 rounded-full px-4 py-1.5 text-sm transition-colors',
                tab === t.id ? 'bg-foreground text-background' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              {t.label} <span className="opacity-70">{n}</span>
            </button>
          )
        })}
      </div>
      {list.length === 0 ? (
        <div className="rounded-2xl border border-dashed p-10 text-center text-sm text-muted-foreground">
          {tab === 'todo' ? 'Onay bekleyen gönderi yok. Yeni rehber yayınlanınca taslaklar burada görünür.' : 'Burada henüz gönderi yok.'}
        </div>
      ) : (
        <div className="grid gap-5 xl:grid-cols-2">
          {list.map((p) => (
            <IgCard key={p.id} post={p} />
          ))}
        </div>
      )}
    </div>
  )
}

function IgCard({ post }: { post: IgPostRow }) {
  const router = useRouter()
  const [caption, setCaption] = useState(post.caption)
  const [when, setWhen] = useState(toLocalInput(post.scheduled_at))
  const [busy, setBusy] = useState<null | 'render' | 'save' | 'approve' | 'delete'>(null)
  const [, startTransition] = useTransition()
  const editable = ['draft', 'failed', 'approved'].includes(post.status)
  const isReel = post.media_type === 'REELS'
  const st = STATUS[post.status] ?? { label: post.status, cls: 'bg-muted text-foreground' }
  const tags = caption.match(/(^|\s)#[^\s#]+/g)?.length ?? 0
  const dirty = caption !== post.caption || when !== toLocalInput(post.scheduled_at)
  const title =
    (post.spec?.title as string) || (post.spec?.cover_title as string) || post.guide_slug || 'Gönderi'

  const run = async (kind: NonNullable<typeof busy>, fn: () => Promise<{ ok: boolean; error?: string }>, okMsg: string) => {
    setBusy(kind)
    try {
      const r = await fn()
      if (!r.ok) toast.error(r.error ?? 'İşlem başarısız.')
      else {
        toast.success(okMsg)
        startTransition(() => router.refresh())
      }
    } catch {
      toast.error('Sunucuya ulaşılamadı.')
    } finally {
      setBusy(null)
    }
  }

  const save = () =>
    saveIgPost({ id: post.id, caption, scheduled_at: new Date(when).toISOString() })

  return (
    <article className="flex min-w-0 flex-col overflow-hidden rounded-2xl border bg-card">
      <header className="flex items-start justify-between gap-3 border-b px-5 py-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            {isReel ? <Film className="size-3.5" /> : <Images className="size-3.5" />}
            {isReel ? 'Reels' : 'Kaydırmalı post'}
            {post.guide_slug && (
              <a href={`/rehber/${post.guide_slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-foreground">
                · rehber <ExternalLink className="size-3" />
              </a>
            )}
          </div>
          <h2 className="mt-1 truncate font-medium" title={title}>{title}</h2>
        </div>
        <span className={cn('shrink-0 rounded-full px-2.5 py-1 text-xs font-medium', st.cls)}>{st.label}</span>
      </header>

      <div className="border-b bg-muted/40 p-4">
        {!post.media_url ? (
          <div className="flex h-56 flex-col items-center justify-center gap-3 text-center text-sm text-muted-foreground">
            Görseller henüz oluşturulmadı.
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => run('render', () => renderIgPost(post.id), isReel ? 'Video hazır.' : 'Görseller hazır.')}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-emerald-700 px-5 font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
            >
              {busy === 'render' ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
              {busy === 'render' ? (isReel ? 'Video hazırlanıyor (~1 dk)…' : 'Hazırlanıyor…') : isReel ? 'Video ve kapağı oluştur' : 'Görselleri oluştur'}
            </button>
          </div>
        ) : isReel ? (
          <div className="flex gap-3 overflow-x-auto">
            {post.cover_url && (
              <figure className="shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={post.cover_url} alt="Reels kapağı" className="h-80 w-auto rounded-lg border" />
                <figcaption className="mt-1 text-center text-xs text-muted-foreground">Kapak</figcaption>
              </figure>
            )}
            <figure className="shrink-0">
              <video src={post.media_url} controls playsInline preload="metadata" className="h-80 w-auto rounded-lg border bg-black" />
              <figcaption className="mt-1 text-center text-xs text-muted-foreground">Video (sesli)</figcaption>
            </figure>
          </div>
        ) : (
          <div className="flex snap-x gap-3 overflow-x-auto pb-1">
            {(post.media_urls ?? [post.media_url]).map((u, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={u} src={u} alt={`Kart ${i + 1}`} className="h-72 w-auto shrink-0 snap-start rounded-lg border" />
            ))}
          </div>
        )}
        {post.media_url && editable && post.status !== 'approved' && (
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => run('render', () => renderIgPost(post.id), 'Yeniden oluşturuldu.')}
            className="mt-3 inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground disabled:opacity-60"
          >
            {busy === 'render' ? <Loader2 className="size-3.5 animate-spin" /> : <RotateCcw className="size-3.5" />}
            Yeniden oluştur
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-4 p-5">
        {post.error && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-700 dark:text-red-400">{post.error}</p>}
        <label className="space-y-1.5">
          <span className="flex justify-between text-sm font-medium">
            Açıklama
            <span className={cn('font-normal', tags > 5 ? 'text-red-600 dark:text-red-400' : 'text-muted-foreground')}>
              {tags}/5 hashtag · {caption.length}/2200
            </span>
          </span>
          <textarea
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            disabled={!editable}
            rows={7}
            className="w-full rounded-lg border bg-transparent px-3 py-2 text-sm leading-relaxed outline-none focus:border-foreground/40 disabled:opacity-70"
          />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-medium">Paylaşım zamanı</span>
          <input
            type="datetime-local"
            value={when}
            onChange={(e) => setWhen(e.target.value)}
            disabled={!editable}
            className="h-10 w-full rounded-lg border bg-transparent px-3 text-sm outline-none focus:border-foreground/40 disabled:opacity-70"
          />
        </label>

        {post.status === 'published' && post.published_at && (
          <p className="text-sm text-muted-foreground">Yayınlandı: {new Date(post.published_at).toLocaleString('tr-TR')}</p>
        )}

        {editable && (
          <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
            {dirty && (
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => run('save', save, 'Kaydedildi.')}
                className="inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium hover:bg-muted disabled:opacity-60"
              >
                {busy === 'save' && <Loader2 className="size-4 animate-spin" />}
                Kaydet
              </button>
            )}
            {post.status === 'approved' ? (
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => run('approve', () => setIgApproval(post.id, false), 'Onay geri alındı.')}
                className="inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium hover:bg-muted disabled:opacity-60"
              >
                <Undo2 className="size-4" /> Onayı geri al
              </button>
            ) : (
              <button
                type="button"
                disabled={busy !== null || !post.media_url || tags > 5}
                onClick={() =>
                  run(
                    'approve',
                    async () => {
                      if (dirty) {
                        const r = await save()
                        if (!r.ok) return r
                      }
                      return setIgApproval(post.id, true)
                    },
                    new Date(when) <= new Date() ? 'Onaylandı, birkaç dakika içinde paylaşılır.' : 'Onaylandı, zamanı gelince paylaşılacak.',
                  )
                }
                className="inline-flex h-10 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-medium text-background hover:opacity-90 disabled:opacity-50"
              >
                {busy === 'approve' ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
                Onayla
              </button>
            )}
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => {
                if (confirm('Bu gönderi silinsin mi?')) run('delete', () => deleteIgPost(post.id), 'Silindi.')
              }}
              className="ml-auto inline-flex size-10 items-center justify-center rounded-full text-muted-foreground hover:bg-red-500/10 hover:text-red-600 disabled:opacity-60"
              aria-label="Sil"
            >
              <Trash2 className="size-4" />
            </button>
          </div>
        )}
      </div>
    </article>
  )
}
