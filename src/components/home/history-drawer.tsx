'use client'

import type { ReactNode } from 'react'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'

// Mobil geçmiş çekmecesi; ilk açılışta yüklenir (next/dynamic).
export default function HistoryDrawer({
  open,
  onOpenChange,
  title,
  children,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: ReactNode
  children: ReactNode
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="w-72 gap-0 p-0 sm:max-w-72">
        <SheetTitle className="flex h-14 items-center px-6">{title}</SheetTitle>
        {children}
      </SheetContent>
    </Sheet>
  )
}
