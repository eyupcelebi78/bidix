import { Sidebar } from '@/components/sidebar'

// Bildirimler kök layout'taki Toaster ile gösterilir.
export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-screen bg-background print:bg-white">
      <Sidebar />
      <main className="min-w-0 flex-1 pt-14 lg:pt-0 print:pt-0">
        <div className="mx-auto w-full max-w-6xl p-4 sm:p-6 lg:p-8 print:max-w-none print:p-0">
          {children}
        </div>
      </main>
    </div>
  )
}
