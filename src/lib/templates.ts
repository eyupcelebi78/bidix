export interface BuiltinTemplate {
  key: string
  name: string
  description: string
}

export const BUILTIN_TEMPLATES: BuiltinTemplate[] = [
  { key: 'form', name: 'Teklif Formu', description: 'Klasik teklif formu — kaşe ile basılır' },
  { key: 'modern', name: 'Modern', description: 'Minimalist ve çağdaş tasarım' },
  { key: 'classic', name: 'Klasik', description: 'Geleneksel ve profesyonel görünüm' },
  { key: 'minimal', name: 'Minimal', description: 'Sade ve temiz düzen' },
  { key: 'corporate', name: 'Kurumsal', description: 'Profesyonel iş görünümü' },
  { key: 'elegant', name: 'Zarif', description: 'Sofistike ve şık tasarım' },
  { key: 'bold', name: 'Cesur', description: 'Güçlü ve etkileyici tasarım' },
]

export function getTemplateName(key: string): string {
  return BUILTIN_TEMPLATES.find((t) => t.key === key)?.name ?? key
}

export const TEMPLATE_KEYS = BUILTIN_TEMPLATES.map((t) => t.key)
export const isTemplateKey = (key: unknown): key is string => typeof key === 'string' && TEMPLATE_KEYS.includes(key)
