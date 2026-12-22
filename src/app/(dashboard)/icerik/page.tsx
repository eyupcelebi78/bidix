import Link from 'next/link'
import { Plus, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { contentPath, wordCount, type ContentPage } from '@/lib/content-pages'
import { getAdminClient, NotAllowed } from './admin-guard'

export const dynamic = 'force-dynamic'

const fmt = new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Istanbul' })

export default async function IcerikListPage() {
  const supabase = await getAdminClient()
  if (!supabase) return <NotAllowed />

  const { data } = await supabase
    .from('content_pages')
    .select('id, slug, title, status, noindex, body, updated_at')
    .order('updated_at', { ascending: false })
  const pages = (data ?? []) as Pick<ContentPage, 'id' | 'slug' | 'title' | 'status' | 'noindex' | 'body' | 'updated_at'>[]

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">İçerik</h1>
          <p className="mt-1 text-muted-foreground">Rehber sayfaları. Yazdığın her sayfa bidix.app/rehber altında kendiliğinden yayınlanır.</p>
        </div>
        <Button asChild className="bg-emerald-700 text-white">
          <Link href="/icerik/yeni">
            <Plus className="mr-2 h-4 w-4" />
            Yeni sayfa
          </Link>
        </Button>
      </div>

      {pages.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-10 text-center text-muted-foreground">
          Henüz sayfa yok. “Yeni sayfa” ile ilk rehberini yaz.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="bg-card text-left text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Başlık</th>
                <th className="hidden px-4 py-3 font-medium md:table-cell">Kelime</th>
                <th className="px-4 py-3 font-medium">Durum</th>
                <th className="hidden px-4 py-3 font-medium sm:table-cell">Güncellendi</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-card">
              {pages.map((p) => (
                <tr key={p.id} className="text-foreground">
                  <td className="px-4 py-3">
                    <Link href={`/icerik/${p.id}`} className="font-medium text-foreground hover:text-emerald-700 dark:hover:text-emerald-400">
                      {p.title}
                    </Link>
                    <div className="text-xs text-muted-foreground">/rehber/{p.slug}</div>
                  </td>
                  <td className="hidden px-4 py-3 md:table-cell">{wordCount(p.body)}</td>
                  <td className="px-4 py-3">
                    {p.status === 'published' ? (
                      <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs text-emerald-700 dark:text-emerald-400">
                        Yayında{p.noindex ? ' · noindex' : ''}
                      </span>
                    ) : (
                      <span className="rounded-full bg-muted px-2.5 py-1 text-xs text-foreground">Taslak</span>
                    )}
                  </td>
                  <td className="hidden px-4 py-3 text-muted-foreground sm:table-cell">{fmt.format(new Date(p.updated_at))}</td>
                  <td className="px-4 py-3 text-right">
                    {p.status === 'published' && (
                      <a href={contentPath(p.slug)} target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-foreground" aria-label="Sayfayı aç">
                        <ExternalLink className="inline h-4 w-4" />
                      </a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
