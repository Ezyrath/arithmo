<script setup lang="ts">
  import { computed } from 'vue'
  import { useI18n } from 'vue-i18n'

  const { t } = useI18n()

  const ruleCards = computed(() => [
    {
      icon: 'mdi-shape-outline',
      color: 'primary',
      title: t('rules.card1Title'),
      intro: t('rules.card1Intro'),
      bullets: [t('rules.card1BulletSquare'), t('rules.card1BulletCircle')],
    },
    {
      icon: 'mdi-calculator-variant',
      color: 'info',
      title: t('rules.card2Title'),
      intro: t('rules.card2Intro'),
      bullets: [t('rules.card2BulletStandard'), t('rules.card2BulletSequential')],
    },
    {
      icon: 'mdi-check-decagram',
      color: 'success',
      title: t('rules.card3Title'),
      body: t('rules.card3Body'),
      bullets: [],
    },
    {
      icon: 'mdi-keyboard-outline',
      color: 'warning',
      title: t('rules.card4Title'),
      bullets: [
        t('rules.card4BulletBank'),
        t('rules.card4BulletKeyboard'),
        t('rules.card4BulletPrint'),
      ],
    },
  ])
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
      <v-col
        v-for="card in ruleCards"
        :key="card.title"
        cols="12"
        md="6"
      >
        <v-card border class="pa-5 h-100" elevation="1" rounded="xl">
          <div class="d-flex align-center ga-2 mb-3">
            <v-icon :color="card.color" :icon="card.icon" size="28" />

            <h2 class="text-h6 font-weight-bold">
              {{ card.title }}
            </h2>
          </div>

          <p v-if="card.intro" class="text-body-1 mb-3">
            {{ card.intro }}
          </p>

          <p v-if="card.body" class="text-body-1">
            {{ card.body }}
          </p>

          <ul v-if="card.bullets.length > 0" class="text-body-1 pl-5">
            <li
              v-for="(bullet, bIdx) in card.bullets"
              :key="bIdx"
              :class="{ 'mb-2': bIdx < card.bullets.length - 1 }"
            >
              {{ bullet }}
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
