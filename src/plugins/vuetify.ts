import { useI18n } from 'vue-i18n'
import { createVuetify } from 'vuetify'
import { createVueI18nAdapter } from 'vuetify/locale/adapters/vue-i18n'
import i18n from './i18n'
import '@mdi/font/css/materialdesignicons.css'
import 'vuetify/styles'

export const THEME_STORAGE_KEY = 'equacroisees_theme'

export function getInitialTheme (): 'dark' | 'light' {
  if (typeof window === 'undefined') {
    return 'light'
  }
  const saved = localStorage.getItem(THEME_STORAGE_KEY)
  if (saved === 'dark' || saved === 'light') {
    return saved
  }
  const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches
  return prefersDark ? 'dark' : 'light'
}

const isCypress = typeof window !== 'undefined' && Boolean((window as unknown as { Cypress?: unknown }).Cypress)

export default createVuetify({
  defaults: isCypress
    ? {
        global: { transition: false },
        VDialog: { transition: false },
        VMenu: { transition: false },
        VSnackbar: { transition: false },
        VTooltip: { transition: false },
      }
    : {},
  locale: {
    adapter: createVueI18nAdapter({ i18n, useI18n }),
  },
  theme: {
    defaultTheme: getInitialTheme(),
    themes: {
      light: {
        dark: false,
        colors: {
          'primary': '#1D4ED8',
          'secondary': '#475569',
          'error': '#DC2626',
          'info': '#0284C7',
          'success': '#15803D',
          'warning': '#B45309',
          'background': '#FAF8F5',
          'surface': '#FFFFFF',
          'surface-bright': '#FFFFFF',
          'surface-light': '#F4F1EA',
          'surface-variant': '#EAE5DC',
          'on-surface-variant': '#475569',
          'on-surface': '#0F172A',
          'on-background': '#0F172A',
        },
      },
      dark: {
        dark: true,
        colors: {
          'primary': '#60A5FA',
          'secondary': '#94A3B8',
          'error': '#F87171',
          'info': '#38BDF8',
          'success': '#4ADE80',
          'warning': '#FBBF24',
          'background': '#0F172A',
          'surface': '#1E293B',
          'surface-bright': '#334155',
          'surface-light': '#273549',
          'surface-variant': '#273549',
          'on-surface-variant': '#CBD5E1',
          'on-surface': '#F8FAFC',
          'on-background': '#F8FAFC',
        },
      },
    },
  },
})
