import { notFound } from 'next/navigation'
import { ContentEditor } from '@/components/content-editor'
import type { ContentPage } from '@/lib/content-pages'
import { getAdminClient, NotAllowed } from '../admin-guard'

export const dynamic = 'force-dynamic'

export default async function EditContentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await getAdminClient()
  if (!supabase) return <NotAllowed />
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound()
  const { data } = await supabase.from('content_pages').select('*').eq('id', id).maybeSingle()
  if (!data) notFound()
  return <ContentEditor initial={data as ContentPage} />
}
