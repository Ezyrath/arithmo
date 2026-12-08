<script setup lang="ts">
  import type { SupportedLocale } from '@/locales'
  import { computed, ref, watch } from 'vue'
  import { useI18n } from 'vue-i18n'
  import CrossmathBoard from '@/components/CrossmathBoard.vue'
  import { createRandomSeed } from '@/engine/generator'
  import { DIFFICULTY_META, type PrecedenceMode } from '@/engine/types'
  import {
    buildBookletPuzzles,
    type DifficultySelection,
    generateBookletPdf,
  } from '@/pdf/pdfBooklet'

  const { t, locale } = useI18n()

  const title = ref(t('print.defaultBookletTitle'))
  const hasCustomTitle = ref(false)
  const puzzlePageCount = ref<number>(3)
  const puzzlesPerPage = ref<1 | 2 | 4>(2)
  const difficultyMode = ref<DifficultySelection>('progressive')
  const precedence = ref<PrecedenceMode>('standard')
  const showNumberBank = ref<boolean>(true)
  const baseSeed = ref<string>(createRandomSeed('CAHIER'))

  const previewTab = ref<'puzzles' | 'solutions'>('puzzles')
  const isGeneratingPdf = ref(false)
  const feedbackSnackbar = ref(false)
  const feedbackText = ref('')
  const lastGeneratedInfo = ref<{
    filename: string
    totalPages: number
    puzzlePages: number
    solutionPages: number
    byteLength: number
  } | null>(null)

  watch(locale, () => {
    if (!hasCustomTitle.value) {
      title.value = t('print.defaultBookletTitle')
    }
  })

  function onTitleInput (val: string): void {
    title.value = val
    hasCustomTitle.value = true
  }

  const quickPageCounts = [1, 2, 5, 10, 15, 20] as const

  const difficultyChoices = computed<Array<{ value: DifficultySelection, label: string }>>(() => [
    { value: 'progressive', label: t('difficulty.progressive') },
    { value: 'easy', label: t('print.diffEasyOnly') },
    { value: 'medium', label: t('print.diffMediumOnly') },
    { value: 'hard', label: t('print.diffHardOnly') },
    { value: 'expert', label: t('print.diffExpertOnly') },
  ])

  const layoutChoices = computed<Array<{ value: 1 | 2 | 4, label: string, desc: string }>>(() => [
    {
      value: 1,
      label: t('print.layout1Label'),
      desc: t('print.layout1Desc'),
    },
    {
      value: 2,
      label: t('print.layout2Label'),
      desc: t('print.layout2Desc'),
    },
    {
      value: 4,
      label: t('print.layout4Label'),
      desc: t('print.layout4Desc'),
    },
  ])

  const clampedPages = computed<number>(() => {
    const num = Number(puzzlePageCount.value)
    if (!Number.isFinite(num) || num < 1) {
      return 1
    }
    return Math.min(30, Math.floor(num))
  })

  const totalPuzzleCount = computed<number>(() => clampedPages.value * puzzlesPerPage.value)

  const estimatedSolutionPages = computed<number>(() => {
    return Math.max(1, Math.ceil(totalPuzzleCount.value / 12))
  })

  const previewPuzzles = computed(() => {
    const previewPages = Math.min(clampedPages.value, Math.max(1, Math.ceil(6 / puzzlesPerPage.value)))
    return buildBookletPuzzles({
      title: title.value,
      puzzlePageCount: previewPages,
      puzzlesPerPage: puzzlesPerPage.value,
      difficultyMode: difficultyMode.value,
      precedence: precedence.value,
      showNumberBank: showNumberBank.value,
      baseSeed: baseSeed.value,
    })
  })

  watch(puzzlePageCount, val => {
    if (val < 1) {
      puzzlePageCount.value = 1
    } else if (val > 30) {
      puzzlePageCount.value = 30
    }
  })

  function reshuffleBooklet (): void {
    baseSeed.value = createRandomSeed('CAHIER')
  }

  function buildFullPdf () {
    return generateBookletPdf({
      title: title.value,
      puzzlePageCount: clampedPages.value,
      puzzlesPerPage: puzzlesPerPage.value,
      difficultyMode: difficultyMode.value,
      precedence: precedence.value,
      showNumberBank: showNumberBank.value,
      baseSeed: baseSeed.value,
      locale: locale.value as SupportedLocale,
    })
  }

  function downloadPdf (): void {
    isGeneratingPdf.value = true
    try {
      const booklet = buildFullPdf()
      const blob = new Blob([booklet.pdfBytes as BlobPart], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)

      const link = document.createElement('a')
      link.href = url
      link.download = booklet.filename
      document.body.append(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(url), 5000)

      lastGeneratedInfo.value = {
        filename: booklet.filename,
        totalPages: booklet.totalPages,
        puzzlePages: booklet.puzzlePages,
        solutionPages: booklet.solutionPages,
        byteLength: booklet.pdfBytes.byteLength,
      }
      feedbackText.value = t('print.readySnackbar', {
        puzzlePages: booklet.puzzlePages,
        solutionPages: booklet.solutionPages,
      })
      feedbackSnackbar.value = true
    } finally {
      isGeneratingPdf.value = false
    }
  }

  function openAndPrintPdf (): void {
    isGeneratingPdf.value = true
    try {
      const booklet = buildFullPdf()
      const blob = new Blob([booklet.pdfBytes as BlobPart], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)
      const win = window.open(url, '_blank')
      if (win) {
        win.addEventListener('load', () => {
          win.print()
        })
      }
      lastGeneratedInfo.value = {
        filename: booklet.filename,
        totalPages: booklet.totalPages,
        puzzlePages: booklet.puzzlePages,
        solutionPages: booklet.solutionPages,
        byteLength: booklet.pdfBytes.byteLength,
      }
      feedbackText.value = t('print.openingPrintSnackbar')
      feedbackSnackbar.value = true
    } finally {
      isGeneratingPdf.value = false
    }
  }
</script>

<template>
  <v-container class="py-6" style="max-width: 1340px;">
    <div class="mb-6">
      <h1 class="text-h4 font-weight-bold mb-1" data-testid="print-page-heading">
        {{ t('print.pageTitle') }}
      </h1>

      <p class="text-body-1 text-medium-emphasis">
        {{ t('print.pageSubtitle') }}
      </p>
    </div>

    <v-row>
      <!-- Panneau de configuration du PDF -->
      <v-col cols="12" lg="4" md="5">
        <v-card border class="pa-5" elevation="1" rounded="xl">
          <div class="text-h6 font-weight-bold mb-4">
            {{ t('print.settingsHeading') }}
          </div>

          <v-text-field
            class="mb-3"
            color="primary"
            data-testid="pdf-title-input"
            density="comfortable"
            :label="t('print.bookletTitleLabel')"
            :model-value="title"
            prepend-inner-icon="mdi-format-title"
            variant="outlined"
            @update:model-value="onTitleInput"
          />

          <div class="text-caption font-weight-bold text-medium-emphasis mb-2">
            {{ t('print.pageCountSection') }}
          </div>

          <div class="d-flex flex-wrap ga-2 mb-3">
            <v-btn
              v-for="count in quickPageCounts"
              :key="count"
              :color="clampedPages === count ? 'primary' : 'secondary'"
              :data-testid="`quick-pages-${count}`"
              rounded="pill"
              size="small"
              :variant="clampedPages === count ? 'flat' : 'tonal'"
              @click="puzzlePageCount = count"
            >
              {{ count === 1 ? t('print.quickPageSingle', { count }) : t('print.quickPagePlural', { count }) }}
            </v-btn>
          </div>

          <v-text-field
            v-model.number="puzzlePageCount"
            class="mb-3"
            color="primary"
            data-testid="pdf-pages-input"
            density="comfortable"
            :hint="t('print.exactPagesHint')"
            :label="t('print.exactPagesLabel')"
            max="30"
            min="1"
            persistent-hint
            type="number"
            variant="outlined"
          />

          <div class="text-caption font-weight-bold text-medium-emphasis mt-4 mb-2">
            {{ t('print.layoutSection') }}
          </div>

          <v-radio-group
            v-model="puzzlesPerPage"
            color="primary"
            density="comfortable"
            hide-details
          >
            <v-radio
              v-for="item in layoutChoices"
              :key="item.value"
              class="mb-2"
              :data-testid="`per-page-radio-${item.value}`"
              :value="item.value"
            >
              <template #label>
                <div>
                  <div class="font-weight-bold text-body-2">{{ item.label }}</div>
                  <div class="text-caption text-medium-emphasis">{{ item.desc }}</div>
                </div>
              </template>
            </v-radio>
          </v-radio-group>

          <v-select
            v-model="difficultyMode"
            class="mt-4"
            color="primary"
            data-testid="pdf-difficulty-select"
            density="comfortable"
            item-title="label"
            item-value="value"
            :items="difficultyChoices"
            :label="t('print.difficultySelectLabel')"
            variant="outlined"
          />

          <div class="text-caption font-weight-bold text-medium-emphasis mb-2">
            {{ t('print.precedenceSection') }}
          </div>

          <v-btn-toggle
            v-model="precedence"
            class="w-100 mb-3"
            color="primary"
            density="comfortable"
            mandatory
            rounded="lg"
            variant="outlined"
          >
            <v-btn class="flex-1-1" data-testid="pdf-prec-standard" size="small" value="standard">
              {{ t('print.precStandardBtn') }}
            </v-btn>

            <v-btn class="flex-1-1" data-testid="pdf-prec-sequential" size="small" value="sequential">
              {{ t('print.precSequentialBtn') }}
            </v-btn>
          </v-btn-toggle>

          <v-switch
            v-model="showNumberBank"
            color="primary"
            density="compact"
            hide-details
            :label="t('print.showBankSwitch')"
          />

          <!-- Résumé clair du document généré -->
          <v-sheet
            border
            class="pa-3 rounded-lg my-4"
            color="surface-light"
            data-testid="pdf-summary-box"
          >
            <div class="text-body-2 font-weight-bold mb-1">
              {{ t('print.summaryHeading') }}
            </div>

            <ul class="text-body-2 pl-4 text-medium-emphasis">
              <li>
                {{ t('print.summaryPuzzles', { puzzles: totalPuzzleCount, pages: clampedPages }) }}
              </li>

              <li>
                {{
                  estimatedSolutionPages === 1
                    ? t('print.summarySolutionsSingle')
                    : t('print.summarySolutionsPlural', { pages: estimatedSolutionPages })
                }}
              </li>

              <li>
                {{ t('print.summaryTotal', { total: clampedPages + estimatedSolutionPages }) }}
              </li>
            </ul>
          </v-sheet>

          <v-btn
            block
            class="font-weight-bold mb-3"
            color="primary"
            data-testid="download-pdf-btn"
            height="50"
            :loading="isGeneratingPdf"
            prepend-icon="mdi-file-pdf-box"
            rounded="pill"
            size="large"
            variant="flat"
            @click="downloadPdf"
          >
            {{ t('print.downloadBtn') }}
          </v-btn>

          <div class="d-flex ga-2">
            <v-btn
              class="flex-1-1 font-weight-bold"
              color="info"
              data-testid="open-print-pdf-btn"
              :loading="isGeneratingPdf"
              prepend-icon="mdi-printer"
              rounded="pill"
              variant="tonal"
              @click="openAndPrintPdf"
            >
              {{ t('print.printBtn') }}
            </v-btn>

            <v-btn
              class="flex-1-1 font-weight-bold"
              color="secondary"
              data-testid="reshuffle-pdf-btn"
              prepend-icon="mdi-refresh"
              rounded="pill"
              variant="tonal"
              @click="reshuffleBooklet"
            >
              {{ t('print.shuffleBtn') }}
            </v-btn>
          </div>

          <v-alert
            v-if="lastGeneratedInfo"
            class="mt-4"
            color="success"
            data-testid="pdf-generated-confirmation"
            density="compact"
            icon="mdi-check-circle-outline"
            rounded="lg"
            variant="tonal"
          >
            {{
              t('print.generatedConfirm', {
                filename: lastGeneratedInfo.filename,
                puzzlePages: lastGeneratedInfo.puzzlePages,
                solutionPages: lastGeneratedInfo.solutionPages,
              })
            }}
          </v-alert>
        </v-card>
      </v-col>

      <!-- Aperçu visuel en direct des grilles & solutions -->
      <v-col cols="12" lg="8" md="7">
        <v-card border class="pa-5" elevation="1" rounded="xl">
          <div class="d-flex flex-wrap align-center justify-space-between ga-3 mb-4">
            <div>
              <div class="text-h6 font-weight-bold">
                {{ t('print.previewHeading') }}
              </div>

              <div class="text-caption text-medium-emphasis">
                {{ t('print.previewSub', { seed: baseSeed }) }}
              </div>
            </div>

            <v-btn-toggle
              v-model="previewTab"
              color="primary"
              density="comfortable"
              mandatory
              rounded="pill"
              variant="outlined"
            >
              <v-btn data-testid="preview-tab-puzzles" size="small" value="puzzles">
                {{ t('print.tabPuzzles') }}
              </v-btn>

              <v-btn data-testid="preview-tab-solutions" size="small" value="solutions">
                {{ t('print.tabSolutions') }}
              </v-btn>
            </v-btn-toggle>
          </div>

          <v-row>
            <v-col
              v-for="(puz, idx) in previewPuzzles"
              :key="puz.id"
              cols="12"
              :md="puzzlesPerPage === 1 ? 12 : 6"
            >
              <v-sheet
                border
                class="pa-4 rounded-xl h-100"
                :data-testid="`preview-card-${idx + 1}`"
              >
                <div class="d-flex align-center justify-space-between mb-3">
                  <span class="font-weight-bold text-subtitle-2">
                    {{
                      previewTab === 'solutions'
                        ? t('print.cardSolutionTitle', { num: idx + 1 })
                        : t('print.cardPuzzleTitle', { num: idx + 1 })
                    }}
                  </span>

                  <v-chip
                    :color="DIFFICULTY_META[puz.difficulty].color"
                    size="x-small"
                    variant="tonal"
                  >
                    {{ t(`difficulty.${puz.difficulty}.label`) }}
                  </v-chip>
                </div>

                <CrossmathBoard
                  :interactive="false"
                  :puzzle="puz"
                  :show-solution="previewTab === 'solutions'"
                />

                <div
                  v-if="showNumberBank && previewTab === 'puzzles'"
                  class="mt-3 pa-2 rounded-lg text-caption text-center font-weight-medium"
                  style="background: rgba(var(--v-theme-on-surface), 0.04);"
                >
                  <strong>{{ t('print.bankLabel') }}</strong>
                  {{ puz.numberBank.join(' · ') }}
                </div>
              </v-sheet>
            </v-col>
          </v-row>

          <div
            v-if="totalPuzzleCount > previewPuzzles.length"
            class="text-center text-body-2 text-medium-emphasis mt-4"
          >
            {{
              t('print.morePuzzlesNote', {
                shown: previewPuzzles.length,
                total: totalPuzzleCount,
              })
            }}
          </div>
        </v-card>
      </v-col>
    </v-row>

    <v-snackbar v-model="feedbackSnackbar" color="success" timeout="4000">
      {{ feedbackText }}
    </v-snackbar>
  </v-container>
</template>
