'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { AuthField, AuthShell, authButtonClass, authErrorTr } from '@/components/auth/auth-shell'
import { track } from '@/components/site-tracker'
import { GoogleButton } from '@/components/auth/google-button'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  // Google girişinden hata ile dönüldüyse bildir.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('hata') !== 'google') return
    // Bildirim alanı hazır olsun diye bir sonraki turda göster.
    const t = setTimeout(() => toast.error('Google ile giriş tamamlanamadı. Lütfen tekrar dene.'), 0)
    return () => clearTimeout(t)
  }, [])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    const { error } = await createClient().auth.signInWithPassword({ email, password })

    if (error) {
      toast.error(authErrorTr(error.message))
      setLoading(false)
      return
    }

    toast.success('Hoş geldin!')
    track('login')
    router.push('/dashboard')
    router.refresh()
  }

  return (
    <AuthShell title="Tekrar hoş geldin" subtitle="Tekliflerine ve firma bilgilerine ulaşmak için giriş yap.">
      <GoogleButton />
      <form onSubmit={handleLogin} className="space-y-4">
        <AuthField
          id="email"
          label="E-posta"
          type="email"
          autoComplete="email"
          placeholder="ornek@firma.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <AuthField
          id="password"
          label="Şifre"
          type="password"
          autoComplete="current-password"
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <button type="submit" disabled={loading} className={`${authButtonClass} mt-2`}>
          {loading && <Loader2 className="size-4 animate-spin" />}
          Giriş yap
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Hesabın yok mu?{' '}
        <Link href="/register" className="font-medium text-foreground underline-offset-4 hover:underline">
          Ücretsiz kaydol
        </Link>
      </p>
    </AuthShell>
  )
}
