'use client'

import { useEffect, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Tables } from '@/lib/database.types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  downloadProductTemplate,
  parseProductExcel,
  type ParseResult,
} from '@/lib/product-excel'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'
import { Plus, Pencil, Trash2, Search, Loader2, FileDown, FileUp, CheckCircle2, AlertTriangle } from 'lucide-react'

type Product = Tables<'products'>

const UNITS = ['adet', 'kg', 'mt', 'paket', 'kutu', 'litre', 'm²', 'm³']
const VAT_RATES = [0, 1, 8, 10, 18, 20]

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)

  // Excel import state
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [importOpen, setImportOpen] = useState(false)
  const [importResult, setImportResult] = useState<ParseResult | null>(null)
  const [importFileName, setImportFileName] = useState('')
  const [importing, setImporting] = useState(false)

  // Form state
  const [name, setName] = useState('')
  const [brand, setBrand] = useState('')
  const [unit, setUnit] = useState('adet')
  const [unitPrice, setUnitPrice] = useState('')
  const [vatRate, setVatRate] = useState('18')

  const supabase = createClient()

  const fetchProducts = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      toast.error('Ürünler yüklenemedi')
      return
    }

    setProducts(data || [])
    setLoading(false)
  }

  useEffect(() => {
    fetchProducts()
  }, [])

  const resetForm = () => {
    setName('')
    setBrand('')
    setUnit('adet')
    setUnitPrice('')
    setVatRate('18')
    setEditingProduct(null)
  }

  const openCreateDialog = () => {
    resetForm()
    setDialogOpen(true)
  }

  const openEditDialog = (product: Product) => {
    setEditingProduct(product)
    setName(product.name)
    setBrand(product.brand || '')
    setUnit(product.unit)
    setUnitPrice(product.unit_price.toString())
    setVatRate(product.vat_rate.toString())
    setDialogOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      toast.error('Oturum bulunamadı')
      setSaving(false)
      return
    }

    const productData = {
      name,
      brand: brand || null,
      unit,
      unit_price: parseFloat(unitPrice) || 0,
      vat_rate: parseFloat(vatRate),
      user_id: user.id,
    }

    if (editingProduct) {
      const { error } = await supabase
        .from('products')
        .update(productData)
        .eq('id', editingProduct.id)

      if (error) {
        toast.error('Ürün güncellenemedi')
        setSaving(false)
        return
      }
      toast.success('Ürün güncellendi')
    } else {
      const { error } = await supabase
        .from('products')
        .insert(productData)

      if (error) {
        toast.error('Ürün eklenemedi')
        setSaving(false)
        return
      }
      toast.success('Ürün eklendi')
    }

    setSaving(false)
    setDialogOpen(false)
    resetForm()
    fetchProducts()
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Bu ürünü silmek istediğinize emin misiniz?')) return

    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', id)

    if (error) {
      toast.error('Ürün silinemedi')
      return
    }

    toast.success('Ürün silindi')
    fetchProducts()
  }

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    // Reset input so selecting the same file again re-triggers onChange
    if (fileInputRef.current) fileInputRef.current.value = ''
    if (!file) return

    setImportFileName(file.name)
    try {
      const result = await parseProductExcel(file)
      setImportResult(result)
      setImportOpen(true)
    } catch {
      toast.error('Dosya okunamadı. Lütfen geçerli bir Excel dosyası seçin.')
    }
  }

  const handleImportConfirm = async () => {
    if (!importResult || importResult.valid.length === 0) return
    setImporting(true)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      toast.error('Oturum bulunamadı')
      setImporting(false)
      return
    }

    const payload = importResult.valid.map((r) => ({
      name: r.name,
      brand: r.brand,
      unit: r.unit,
      unit_price: r.unit_price,
      vat_rate: r.vat_rate,
      user_id: user.id,
    }))

    const { error } = await supabase.from('products').insert(payload)

    setImporting(false)

    if (error) {
      toast.error('Ürünler içe aktarılamadı')
      return
    }

    toast.success(`${payload.length} ürün başarıyla eklendi`)
    setImportOpen(false)
    setImportResult(null)
    setImportFileName('')
    fetchProducts()
  }

  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.brand?.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Ürünler</h1>
          <p className="mt-1 text-muted-foreground">Ürün kataloğunuzu yönetin</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            onClick={downloadProductTemplate}
            variant="outline"
            className="border-border text-foreground hover:bg-muted"
          >
            <FileDown className="mr-2 h-4 w-4" />
            Excel Şablonu İndir
          </Button>
          <Button
            onClick={() => fileInputRef.current?.click()}
            variant="outline"
            className="border-border text-foreground hover:bg-muted"
          >
            <FileUp className="mr-2 h-4 w-4" />
            Excel&apos;den İçe Aktar
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={handleFileSelected}
          />
          <Button onClick={openCreateDialog} className="bg-emerald-700 text-white">
            <Plus className="mr-2 h-4 w-4" />
            Ürün Ekle
          </Button>
        </div>
      </div>

      {/* İçe aktarma ipucu */}
      <div className="rounded-lg border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
        Çok sayıda ürünü tek tek eklemeyin: <span className="text-foreground">Excel Şablonu İndir</span> ile
        şablonu alın, doldurun ve <span className="text-foreground">Excel&apos;den İçe Aktar</span> ile
        toplu olarak yükleyin.
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Ürün veya marka ara..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="border-border bg-card pl-10 text-foreground placeholder:text-muted-foreground"
        />
      </div>

      {/* Table */}
      <div className="rounded-lg border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow className="border-border hover:bg-transparent">
              <TableHead className="text-foreground">Ürün Adı</TableHead>
              <TableHead className="text-foreground">Marka</TableHead>
              <TableHead className="text-foreground">Birim</TableHead>
              <TableHead className="text-right text-foreground">Birim Fiyat</TableHead>
              <TableHead className="text-right text-foreground">KDV</TableHead>
              <TableHead className="text-right text-foreground">İşlemler</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                  <Loader2 className="mx-auto h-6 w-6 animate-spin" />
                </TableCell>
              </TableRow>
            ) : filteredProducts.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                  {search ? 'Arama sonucu bulunamadı' : 'Henüz ürün eklenmemiş'}
                </TableCell>
              </TableRow>
            ) : (
              filteredProducts.map((product) => (
                <TableRow key={product.id} className="border-border">
                  <TableCell className="font-medium text-foreground">{product.name}</TableCell>
                  <TableCell className="text-foreground">{product.brand || '-'}</TableCell>
                  <TableCell className="text-foreground">{product.unit}</TableCell>
                  <TableCell className="text-right text-foreground">
                    ₺{product.unit_price.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell className="text-right text-foreground">%{product.vat_rate}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openEditDialog(product)}
                        className="text-muted-foreground hover:text-foreground"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(product.id)}
                        className="text-muted-foreground hover:text-red-600 dark:hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="border-border bg-card text-foreground">
          <DialogHeader>
            <DialogTitle>
              {editingProduct ? 'Ürün Düzenle' : 'Yeni Ürün Ekle'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">Ürün Adı *</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="border-border bg-muted text-foreground"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="brand">Marka</Label>
                <Input
                  id="brand"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  className="border-border bg-muted text-foreground"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Birim</Label>
                  <Select value={unit} onValueChange={setUnit}>
                    <SelectTrigger className="border-border bg-muted text-foreground">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="border-border bg-muted">
                      {UNITS.map((u) => (
                        <SelectItem key={u} value={u} className="text-foreground hover:bg-muted">
                          {u}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>KDV Oranı</Label>
                  <Select value={vatRate} onValueChange={setVatRate}>
                    <SelectTrigger className="border-border bg-muted text-foreground">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="border-border bg-muted">
                      {VAT_RATES.map((v) => (
                        <SelectItem key={v} value={v.toString()} className="text-foreground hover:bg-muted">
                          %{v}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="price">Birim Fiyat (KDV Hariç) *</Label>
                <Input
                  id="price"
                  type="number"
                  step="0.01"
                  min="0"
                  value={unitPrice}
                  onChange={(e) => setUnitPrice(e.target.value)}
                  required
                  className="border-border bg-muted text-foreground"
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setDialogOpen(false)}
                className="text-foreground"
              >
                İptal
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="bg-emerald-700 text-white"
              >
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {editingProduct ? 'Güncelle' : 'Ekle'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Excel içe aktarma önizleme diyaloğu */}
      <Dialog open={importOpen} onOpenChange={(o) => { if (!importing) setImportOpen(o) }}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-hidden border-border bg-card text-foreground">
          <DialogHeader>
            <DialogTitle>Excel İçe Aktarma Önizlemesi</DialogTitle>
          </DialogHeader>

          {importResult && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <span className="text-muted-foreground truncate max-w-[220px]">{importFileName}</span>
                <Badge className="bg-emerald-500/20 text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="mr-1 h-3 w-3" />
                  {importResult.valid.length} geçerli
                </Badge>
                {importResult.errors.length > 0 && (
                  <Badge className="bg-red-500/20 text-red-600 dark:text-red-400">
                    <AlertTriangle className="mr-1 h-3 w-3" />
                    {importResult.errors.length} hatalı
                  </Badge>
                )}
              </div>

              {importResult.valid.length > 0 ? (
                <div className="max-h-[45vh] overflow-y-auto rounded-lg border border-border">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-border hover:bg-transparent">
                        <TableHead className="text-foreground">Ürün Adı</TableHead>
                        <TableHead className="text-foreground">Marka</TableHead>
                        <TableHead className="text-foreground">Birim</TableHead>
                        <TableHead className="text-right text-foreground">Birim Fiyat</TableHead>
                        <TableHead className="text-right text-foreground">KDV</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {importResult.valid.map((r) => (
                        <TableRow key={r.rowNumber} className="border-border">
                          <TableCell className="font-medium text-foreground">{r.name}</TableCell>
                          <TableCell className="text-foreground">{r.brand || '-'}</TableCell>
                          <TableCell className="text-foreground">{r.unit}</TableCell>
                          <TableCell className="text-right text-foreground">
                            ₺{r.unit_price.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
                          </TableCell>
                          <TableCell className="text-right text-foreground">%{r.vat_rate}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="rounded-lg border border-border bg-muted/50 p-4 text-center text-sm text-muted-foreground">
                  İçe aktarılacak geçerli ürün bulunamadı. Şablonu indirip doldurduğunuzdan emin olun.
                </div>
              )}

              {importResult.errors.length > 0 && (
                <div className="max-h-[20vh] overflow-y-auto rounded-lg border border-red-500/30 bg-red-500/5 p-3 text-sm">
                  <p className="mb-2 font-medium text-red-600 dark:text-red-400">Atlanacak satırlar:</p>
                  <ul className="space-y-1 text-foreground">
                    {importResult.errors.map((err, i) => (
                      <li key={i}>
                        <span className="text-muted-foreground">Satır {err.rowNumber}:</span> {err.message}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setImportOpen(false)}
              disabled={importing}
              className="text-foreground"
            >
              İptal
            </Button>
            <Button
              type="button"
              onClick={handleImportConfirm}
              disabled={importing || !importResult || importResult.valid.length === 0}
              className="bg-emerald-700 text-white"
            >
              {importing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {importResult ? `İçe Aktar (${importResult.valid.length} ürün)` : 'İçe Aktar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

