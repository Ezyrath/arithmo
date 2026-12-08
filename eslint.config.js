import vuetify from 'eslint-config-vuetify'

export default vuetify({
  ts: true,
}).then(configs => [
  {
    ignores: [
      'dist/**',
      'node_modules/**',
      'cypress/screenshots/**',
      'cypress/videos/**',
      'cypress/downloads/**',
    ],
  },
  ...configs,
])
