'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { 
  LayoutDashboard, 
  Package, 
  Building2, 
  Stamp, 
  FileText, 
  FilePlus,
  FileStack,
  BookOpen,
  Newspaper,
  Instagram,
  BarChart3,
  Wrench,
  GraduationCap,
  LogOut,
  Menu,
  X
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { ThemeToggle } from '@/components/theme-toggle'

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/products', label: 'Ürünler', icon: Package },
  { href: '/companies', label: 'Firmalar', icon: Building2 },
  { href: '/signatures', label: 'Kaşe', icon: Stamp },
  { href: '/templates', label: 'Şablonlar', icon: FileText },
  { href: '/quotes/new', label: 'Teklif Oluştur', icon: FilePlus },
  { href: '/quotes', label: 'Teklifler', icon: FileStack },
  { href: '/ekstre', label: 'Cari Ekstre', icon: BookOpen },
]

// Herkese açık sayfalar: giriş yapmış kullanıcı da araçlara ve rehberlere ulaşabilsin.
const resourceItems = [
  { href: '/araclar', label: 'Ücretsiz Araçlar', icon: Wrench },
  { href: '/rehber', label: 'Rehber', icon: GraduationCap },
]

export function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)

  // Site editörlerine "İçerik" menüsünü göster.
  useEffect(() => {
    let alive = true
    supabase.rpc('is_site_admin').then(({ data }) => {
      if (alive && data === true) setIsAdmin(true)
    })
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const items = isAdmin
    ? [...navItems, { href: '/icerik', label: 'İçerik', icon: Newspaper }, { href: '/instagram', label: 'Instagram', icon: Instagram }, { href: '/istatistik', label: 'İstatistik', icon: BarChart3 }]
    : navItems

  const handleLogout = async () => {
    await supabase.auth.signOut()
    toast.success('Çıkış yapıldı')
    router.push('/login')
    router.refresh()
  }

  const navLink = (item: { href: string; label: string; icon: typeof Wrench }, isActive: boolean) => (
    <Link
      key={item.href}
      href={item.href}
      onClick={() => setMobileOpen(false)}
      className={cn(
        'flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
        isActive
          ? 'bg-muted font-medium text-foreground'
          : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
      )}
    >
      <item.icon className={cn('size-[18px]', isActive && 'text-emerald-700 dark:text-emerald-400')} />
      {item.label}
    </Link>
  )

  const NavContent = () => (
    <div className="flex h-full flex-col">
      {/* Logo */}
      <div className="flex h-14 items-center border-b px-5">
        <Link href="/dashboard" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="flex size-6 items-center justify-center rounded-md bg-emerald-700 text-[13px] font-bold text-white">B</span>
          Bidix
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
        {items.map((item) => {
          // Exact match for specific paths, prefix match for others
          const isActive = item.href === '/quotes'
            ? pathname === '/quotes'
            : item.href === '/quotes/new'
              ? pathname === '/quotes/new'
              : pathname === item.href || pathname.startsWith(item.href + '/')
          return navLink(item, isActive)
        })}
        <p className="px-3 pb-1 pt-5 text-xs font-medium text-muted-foreground">Kaynaklar</p>
        {resourceItems.map((item) => navLink(item, false))}
      </nav>

      {/* Footer */}
      <div className="flex items-center gap-1 border-t p-3">
        <Button
          variant="ghost"
          className="flex-1 justify-start gap-3 px-3 font-normal text-muted-foreground hover:bg-muted hover:text-foreground"
          onClick={handleLogout}
        >
          <LogOut className="size-[18px]" />
          Çıkış yap
        </Button>
        <ThemeToggle />
      </div>
    </div>
  )

  return (
    <>
      {/* Mobile top bar */}
      <header className="fixed inset-x-0 top-0 z-30 flex h-14 items-center gap-2 border-b bg-background/95 px-3 backdrop-blur print:hidden lg:hidden">
        <button
          type="button"
          aria-label={mobileOpen ? 'Menüyü kapat' : 'Menüyü aç'}
          className="flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
          onClick={() => setMobileOpen(!mobileOpen)}
        >
          {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
        <Link href="/dashboard" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="flex size-6 items-center justify-center rounded-md bg-emerald-700 text-[13px] font-bold text-white">B</span>
          Bidix
        </Link>
      </header>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Mobile sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 w-64 transform border-r bg-background transition-transform print:hidden lg:hidden',
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <NavContent />
      </aside>

      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 border-r bg-background print:hidden lg:block">
        <NavContent />
      </aside>
    </>
  )
}
