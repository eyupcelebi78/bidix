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
          <h1 className="text-3xl font-bold text-white">İçerik</h1>
          <p className="mt-1 text-slate-400">Rehber sayfaları. Yazdığın her sayfa bidix.app/rehber altında kendiliğinden yayınlanır.</p>
        </div>
        <Button asChild className="bg-gradient-to-r from-emerald-500 to-cyan-500">
          <Link href="/icerik/yeni">
            <Plus className="mr-2 h-4 w-4" />
            Yeni sayfa
          </Link>
        </Button>
      </div>

      {pages.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-700 p-10 text-center text-slate-400">
          Henüz sayfa yok. “Yeni sayfa” ile ilk rehberini yaz.
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-700">
          <table className="w-full text-sm">
            <thead className="bg-slate-800 text-left text-slate-400">
              <tr>
                <th className="px-4 py-3 font-medium">Başlık</th>
                <th className="hidden px-4 py-3 font-medium md:table-cell">Kelime</th>
                <th className="px-4 py-3 font-medium">Durum</th>
                <th className="hidden px-4 py-3 font-medium sm:table-cell">Güncellendi</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700 bg-slate-800/40">
              {pages.map((p) => (
                <tr key={p.id} className="text-slate-200">
                  <td className="px-4 py-3">
                    <Link href={`/icerik/${p.id}`} className="font-medium text-white hover:text-emerald-400">
                      {p.title}
                    </Link>
                    <div className="text-xs text-slate-500">/rehber/{p.slug}</div>
                  </td>
                  <td className="hidden px-4 py-3 md:table-cell">{wordCount(p.body)}</td>
                  <td className="px-4 py-3">
                    {p.status === 'published' ? (
                      <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs text-emerald-400">
                        Yayında{p.noindex ? ' · noindex' : ''}
                      </span>
                    ) : (
                      <span className="rounded-full bg-slate-600/40 px-2.5 py-1 text-xs text-slate-300">Taslak</span>
                    )}
                  </td>
                  <td className="hidden px-4 py-3 text-slate-400 sm:table-cell">{fmt.format(new Date(p.updated_at))}</td>
                  <td className="px-4 py-3 text-right">
                    {p.status === 'published' && (
                      <a href={contentPath(p.slug)} target="_blank" rel="noreferrer" className="text-slate-400 hover:text-white" aria-label="Sayfayı aç">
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
