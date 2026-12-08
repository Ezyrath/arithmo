<script setup lang="ts">
  import { computed, ref } from 'vue'
  import { useI18n } from 'vue-i18n'
  import { useDisplay, useTheme } from 'vuetify'
  import { SUPPORTED_LOCALES, type SupportedLocale } from '@/locales'
  import { setAppLocale } from '@/plugins/i18n'
  import { THEME_STORAGE_KEY } from '@/plugins/vuetify'

  const { t, locale } = useI18n()
  const theme = useTheme()
  const { smAndDown, mdAndUp } = useDisplay()

  const drawer = ref(false)

  const isDark = computed(() => theme.global.current.value.dark)

  const currentLocaleMeta = computed(() => {
    return SUPPORTED_LOCALES.find(l => l.code === locale.value) ?? SUPPORTED_LOCALES[0]
  })

  function changeLanguage (nextLocale: SupportedLocale): void {
    setAppLocale(nextLocale)
  }

  function toggleTheme (): void {
    const next = isDark.value ? 'light' : 'dark'
    theme.change(next)
    localStorage.setItem(THEME_STORAGE_KEY, next)
  }

  const navItems = computed(() => [
    {
      title: t('nav.play'),
      to: '/',
      icon: 'mdi-gamepad-variant-outline',
      testId: 'nav-play',
    },
    {
      title: t('nav.print'),
      to: '/imprimer',
      icon: 'mdi-printer-outline',
      testId: 'nav-print',
    },
    {
      title: t('nav.rules'),
      to: '/regles',
      icon: 'mdi-book-open-page-variant-outline',
      testId: 'nav-rules',
    },
  ])
</script>

<template>
  <v-app>
    <!-- Barre de navigation supérieure -->
    <v-app-bar border="b" color="surface" elevation="0" height="68">
      <v-container class="d-flex align-center py-0" style="max-width: 1340px;">
        <v-app-bar-nav-icon
          v-if="smAndDown"
          :aria-label="t('nav.openMenu')"
          data-testid="mobile-burger-btn"
          @click="drawer = !drawer"
        />

        <router-link
          class="d-flex align-center text-decoration-none text-high-emphasis mr-6"
          to="/"
        >
          <v-avatar class="mr-3" color="primary" rounded="lg" size="38">
            <v-icon color="white" icon="mdi-calculator-variant" size="22" />
          </v-avatar>

          <div>
            <div class="text-h6 font-weight-bold" style="line-height: 1.1;">
              {{ t('app.title') }}
            </div>

            <div class="text-caption text-medium-emphasis d-none d-sm-block" style="line-height: 1.1;">
              {{ t('app.tagline') }}
            </div>
          </div>
        </router-link>

        <!-- Navigation horizontale Desktop (mdAndUp) -->
        <div v-if="mdAndUp" class="d-flex align-center ga-2">
          <v-btn
            v-for="item in navItems"
            :key="item.to"
            class="font-weight-bold"
            color="primary"
            :data-testid="item.testId"
            :prepend-icon="item.icon"
            rounded="pill"
            :to="item.to"
            :variant="$route.path === item.to ? 'tonal' : 'text'"
          >
            {{ item.title }}
          </v-btn>
        </div>

        <v-spacer />

        <!-- Sélecteur de langue -->
        <v-menu location="bottom end">
          <template #activator="{ props: menuProps }">
            <v-btn
              v-bind="menuProps"
              :aria-label="t('nav.language')"
              class="font-weight-bold mr-2"
              color="secondary"
              data-testid="locale-switcher-btn"
              prepend-icon="mdi-translate"
              rounded="pill"
              variant="tonal"
            >
              {{ currentLocaleMeta.short }}
            </v-btn>
          </template>

          <v-list density="comfortable" min-width="160" nav>
            <v-list-item
              v-for="lang in SUPPORTED_LOCALES"
              :key="lang.code"
              :active="locale === lang.code"
              color="primary"
              :data-testid="`locale-option-${lang.code}`"
              rounded="lg"
              :title="lang.name"
              @click="changeLanguage(lang.code)"
            >
              <template #append>
                <span class="text-caption font-weight-bold text-medium-emphasis">{{ lang.short }}</span>
              </template>
            </v-list-item>
          </v-list>
        </v-menu>

        <!-- Bascule Thème Clair / Sombre -->
        <v-btn
          :aria-label="isDark ? t('nav.switchToLight') : t('nav.switchToDark')"
          color="secondary"
          data-testid="theme-toggle-btn"
          :icon="isDark ? 'mdi-weather-sunny' : 'mdi-weather-night'"
          variant="tonal"
          @click="toggleTheme"
        />
      </v-container>
    </v-app-bar>

    <!-- Tiroir de navigation Mobile (smAndDown) -->
    <v-navigation-drawer
      v-if="smAndDown"
      v-model="drawer"
      temporary
    >
      <v-list class="pa-3" nav>
        <v-list-subheader class="font-weight-bold">
          {{ t('nav.heading') }}
        </v-list-subheader>

        <v-list-item
          v-for="item in navItems"
          :key="item.to"
          color="primary"
          :data-testid="`mobile-${item.testId}`"
          :prepend-icon="item.icon"
          rounded="lg"
          :title="item.title"
          :to="item.to"
          @click="drawer = false"
        />

        <v-divider class="my-3" />

        <v-list-subheader class="font-weight-bold">
          {{ t('nav.language').toUpperCase() }}
        </v-list-subheader>

        <v-list-item
          v-for="lang in SUPPORTED_LOCALES"
          :key="lang.code"
          :active="locale === lang.code"
          color="primary"
          :data-testid="`mobile-locale-${lang.code}`"
          prepend-icon="mdi-translate"
          rounded="lg"
          :title="lang.name"
          @click="changeLanguage(lang.code)"
        />

        <v-divider class="my-3" />

        <v-list-item
          :prepend-icon="isDark ? 'mdi-weather-sunny' : 'mdi-weather-night'"
          rounded="lg"
          :title="isDark ? t('nav.lightThemeLabel') : t('nav.darkThemeLabel')"
          @click="toggleTheme"
        />
      </v-list>
    </v-navigation-drawer>

    <v-main>
      <router-view />
    </v-main>

    <v-footer border="t" class="py-4 text-center d-block" color="surface">
      <div class="text-caption text-medium-emphasis">
        <strong>{{ t('app.title') }}</strong> — {{ t('footer.licenseNotice') }}
      </div>
    </v-footer>
  </v-app>
</template>
