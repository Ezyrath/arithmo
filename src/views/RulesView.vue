<script setup lang="ts">
  import { useI18n } from 'vue-i18n'

  const { t } = useI18n()
</script>

<template>
  <v-container class="py-6" style="max-width: 960px;">
    <h1 class="text-h4 font-weight-bold mb-2" data-testid="rules-heading">
      {{ t('rules.title') }}
    </h1>

    <p class="text-body-1 text-medium-emphasis mb-6">
      {{ t('rules.intro') }}
    </p>

    <v-row>
      <v-col cols="12" md="6">
        <v-card border class="pa-5 h-100" elevation="1" rounded="xl">
          <div class="d-flex align-center ga-2 mb-3">
            <v-icon color="primary" icon="mdi-shape-outline" size="28" />

            <h2 class="text-h6 font-weight-bold">
              {{ t('rules.card1Title') }}
            </h2>
          </div>

          <p class="text-body-1 mb-3">
            {{ t('rules.card1Intro') }}
          </p>

          <ul class="text-body-1 pl-5">
            <li class="mb-2">
              {{ t('rules.card1BulletSquare') }}
            </li>

            <li>
              {{ t('rules.card1BulletCircle') }}
            </li>
          </ul>
        </v-card>
      </v-col>

      <v-col cols="12" md="6">
        <v-card border class="pa-5 h-100" elevation="1" rounded="xl">
          <div class="d-flex align-center ga-2 mb-3">
            <v-icon color="info" icon="mdi-calculator-variant" size="28" />

            <h2 class="text-h6 font-weight-bold">
              {{ t('rules.card2Title') }}
            </h2>
          </div>

          <p class="text-body-1 mb-3">
            {{ t('rules.card2Intro') }}
          </p>

          <ul class="text-body-1 pl-5">
            <li class="mb-2">
              {{ t('rules.card2BulletStandard') }}
            </li>

            <li>
              {{ t('rules.card2BulletSequential') }}
            </li>
          </ul>
        </v-card>
      </v-col>

      <v-col cols="12" md="6">
        <v-card border class="pa-5 h-100" elevation="1" rounded="xl">
          <div class="d-flex align-center ga-2 mb-3">
            <v-icon color="success" icon="mdi-check-decagram" size="28" />

            <h2 class="text-h6 font-weight-bold">
              {{ t('rules.card3Title') }}
            </h2>
          </div>

          <p class="text-body-1">
            {{ t('rules.card3Body') }}
          </p>
        </v-card>
      </v-col>

      <v-col cols="12" md="6">
        <v-card border class="pa-5 h-100" elevation="1" rounded="xl">
          <div class="d-flex align-center ga-2 mb-3">
            <v-icon color="warning" icon="mdi-keyboard-outline" size="28" />

            <h2 class="text-h6 font-weight-bold">
              {{ t('rules.card4Title') }}
            </h2>
          </div>

          <ul class="text-body-1 pl-5">
            <li class="mb-2">
              {{ t('rules.card4BulletBank') }}
            </li>

            <li class="mb-2">
              {{ t('rules.card4BulletKeyboard') }}
            </li>

            <li>
              {{ t('rules.card4BulletPrint') }}
            </li>
          </ul>
        </v-card>
      </v-col>
    </v-row>

    <div class="d-flex flex-wrap justify-center ga-3 mt-6">
      <v-btn
        class="font-weight-bold"
        color="primary"
        prepend-icon="mdi-gamepad-variant-outline"
        rounded="pill"
        size="large"
        to="/"
        variant="flat"
      >
        {{ t('rules.playNowBtn') }}
      </v-btn>

      <v-btn
        class="font-weight-bold"
        color="info"
        prepend-icon="mdi-printer-outline"
        rounded="pill"
        size="large"
        to="/imprimer"
        variant="tonal"
      >
        {{ t('rules.generatePdfBtn') }}
      </v-btn>
    </div>
  </v-container>
</template>
