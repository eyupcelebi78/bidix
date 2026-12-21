'use client'

import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'

// Ana sayfada ilk açılışta yüklenir (next/dynamic), ilk yükleme JS'ini küçültür.
export default function PreviewDialog({
  open,
  onOpenChange,
  title,
  url,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  url: string | null
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[92vh] max-w-[calc(100%-2rem)] flex-col sm:max-w-4xl gap-0 overflow-hidden p-0">
        <DialogHeader className="shrink-0 border-b px-4 py-3">
          <DialogTitle className="text-sm font-medium">{title}</DialogTitle>
        </DialogHeader>
        {url && <iframe src={`${url}#view=FitH`} className="h-[78vh] w-full bg-muted" title="Teklif önizleme" />}
      </DialogContent>
    </Dialog>
  )
}
