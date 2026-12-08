<script setup lang="ts">
  import { computed, ref } from 'vue'
  import { useDisplay, useTheme } from 'vuetify'
  import { THEME_STORAGE_KEY } from '@/plugins/vuetify'

  const theme = useTheme()
  const { smAndDown, mdAndUp } = useDisplay()

  const drawer = ref(false)

  const isDark = computed(() => theme.global.current.value.dark)

  function toggleTheme (): void {
    const next = isDark.value ? 'light' : 'dark'
    theme.change(next)
    localStorage.setItem(THEME_STORAGE_KEY, next)
  }

  const navItems = [
    {
      title: 'Jouer en ligne',
      to: '/',
      icon: 'mdi-gamepad-variant-outline',
      testId: 'nav-play',
    },
    {
      title: 'Cahier PDF à imprimer',
      to: '/imprimer',
      icon: 'mdi-printer-outline',
      testId: 'nav-print',
    },
    {
      title: 'Règles & Astuces',
      to: '/regles',
      icon: 'mdi-book-open-page-variant-outline',
      testId: 'nav-rules',
    },
  ] as const
</script>

<template>
  <v-app>
    <!-- Barre de navigation supérieure -->
    <v-app-bar border="b" color="surface" elevation="0" height="68">
      <v-container class="d-flex align-center py-0" style="max-width: 1340px;">
        <v-app-bar-nav-icon
          v-if="smAndDown"
          aria-label="Ouvrir le menu"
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
            <div class="text-h6 font-weight-bold leading-none" style="line-height: 1.1;">
              ÉquaCroisées
            </div>

            <div class="text-caption text-medium-emphasis d-none d-sm-block" style="line-height: 1.1;">
              Nombres &amp; Opérateurs Croisés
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

        <!-- Bascule Thème Clair / Sombre -->
        <v-btn
          :aria-label="isDark ? 'Passer en mode clair' : 'Passer en mode sombre'"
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
          NAVIGATION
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

        <v-list-item
          :prepend-icon="isDark ? 'mdi-weather-sunny' : 'mdi-weather-night'"
          rounded="lg"
          :title="isDark ? 'Thème clair (Papier)' : 'Thème sombre'"
          @click="toggleTheme"
        />
      </v-list>
    </v-navigation-drawer>

    <v-main>
      <router-view />
    </v-main>

    <v-footer border="t" class="py-4 text-center d-block" color="surface">
      <div class="text-caption text-medium-emphasis">
        <strong>ÉquaCroisées</strong> — Logiciel Libre distribué sous licence
        <strong>GNU AGPL-3.0</strong> · Zéro publicité, zéro pistage, 100 % jouable hors-ligne &amp; imprimable.
      </div>
    </v-footer>
  </v-app>
</template>
