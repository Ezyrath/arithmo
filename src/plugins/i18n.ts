import { createI18n } from 'vue-i18n'
import {
  de as vuetifyDe,
  en as vuetifyEn,
  es as vuetifyEs,
  fr as vuetifyFr,
} from 'vuetify/locale'
import {
  DEFAULT_LOCALE,
  isSupportedLocale,
  messages,
  type SupportedLocale,
} from '@/locales'

export const LOCALE_STORAGE_KEY = 'equacroisees_locale'

export function getInitialLocale (): SupportedLocale {
  if (typeof window === 'undefined') {
    return DEFAULT_LOCALE
  }

  const saved = localStorage.getItem(LOCALE_STORAGE_KEY)
  if (isSupportedLocale(saved)) {
    return saved
  }

  if ((window as unknown as { Cypress?: unknown }).Cypress !== undefined) {
    return DEFAULT_LOCALE
  }

  const browserCode = navigator.language?.slice(0, 2).toLowerCase()
  if (isSupportedLocale(browserCode)) {
    return browserCode
  }

  return DEFAULT_LOCALE
}

const initialLocale = getInitialLocale()

export const i18n = createI18n({
  legacy: false,
  locale: initialLocale,
  fallbackLocale: DEFAULT_LOCALE,
  missingWarn: false,
  fallbackWarn: false,
  messages: {
    fr: { ...messages.fr, $vuetify: vuetifyFr },
    en: { ...messages.en, $vuetify: vuetifyEn },
    es: { ...messages.es, $vuetify: vuetifyEs },
    de: { ...messages.de, $vuetify: vuetifyDe },
  },
})

export function syncDocumentLocaleMeta (locale: SupportedLocale): void {
  if (typeof document === 'undefined') {
    return
  }
  document.documentElement.lang = locale
  document.title = messages[locale].app.documentTitle
}

export function setAppLocale (locale: SupportedLocale): void {
  i18n.global.locale.value = locale
  if (typeof window !== 'undefined') {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale)
  }
  syncDocumentLocaleMeta(locale)
}

syncDocumentLocaleMeta(initialLocale)

export default i18n
