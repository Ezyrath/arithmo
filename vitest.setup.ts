import { config } from '@vue/test-utils'
import i18n, { setAppLocale } from './src/plugins/i18n'

config.global.plugins = [i18n]
setAppLocale('fr')

if (typeof window !== 'undefined') {
  if (!window.URL.createObjectURL) {
    window.URL.createObjectURL = () => 'blob:mock-url'
  }
  if (!window.URL.revokeObjectURL) {
    window.URL.revokeObjectURL = () => {}
  }
}
