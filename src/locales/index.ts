import type { AppMessageSchema } from './schema'
import de from './de'
import en from './en'
import es from './es'
import fr from './fr'

export const SUPPORTED_LOCALES = [
  { code: 'fr', name: 'Français', short: 'FR' },
  { code: 'en', name: 'English', short: 'EN' },
  { code: 'es', name: 'Español', short: 'ES' },
  { code: 'de', name: 'Deutsch', short: 'DE' },
] as const

export type SupportedLocale = typeof SUPPORTED_LOCALES[number]['code']

export const DEFAULT_LOCALE: SupportedLocale = 'fr'

export const messages: Record<SupportedLocale, AppMessageSchema> = {
  fr,
  en,
  es,
  de,
}

export function isSupportedLocale (val: unknown): val is SupportedLocale {
  return typeof val === 'string' && SUPPORTED_LOCALES.some(l => l.code === val)
}

export type { AppMessageSchema } from './schema'
