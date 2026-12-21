import { ContentEditor } from '@/components/content-editor'
import { getAdminClient, NotAllowed } from '../admin-guard'

export const dynamic = 'force-dynamic'

export default async function NewContentPage() {
  if (!(await getAdminClient())) return <NotAllowed />
  return <ContentEditor initial={null} />
}
