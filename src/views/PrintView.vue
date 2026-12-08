<script setup lang="ts">
  import { computed, ref, watch } from 'vue'
  import CrossmathBoard from '@/components/CrossmathBoard.vue'
  import { createRandomSeed } from '@/engine/generator'
  import { DIFFICULTY_META, type PrecedenceMode } from '@/engine/types'
  import {
    buildBookletPuzzles,
    type DifficultySelection,
    generateBookletPdf,
  } from '@/pdf/pdfBooklet'

  const title = ref('Cahier d\'ÉquaCroisées')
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

  const quickPageCounts = [1, 2, 5, 10, 15, 20] as const

  const difficultyChoices: Array<{ value: DifficultySelection, label: string }> = [
    { value: 'progressive', label: 'Progressif (du Doux au Grand Maître)' },
    { value: 'easy', label: 'Doux uniquement (Grilles 5×5)' },
    { value: 'medium', label: 'Classique uniquement (Grilles 7×7)' },
    { value: 'hard', label: 'Avancé uniquement (Grilles 9×9)' },
    { value: 'expert', label: 'Grand Maître uniquement (Grilles 11×11)' },
  ]

  const layoutChoices: Array<{ value: 1 | 2 | 4, label: string, desc: string }> = [
    {
      value: 1,
      label: '1 grille par page (Gros Caractères)',
      desc: 'Confort maximal pour écrire au stylo',
    },
    {
      value: 2,
      label: '2 grilles par page (Format Classique)',
      desc: 'Équilibre idéal lisibilité / papier',
    },
    {
      value: 4,
      label: '4 grilles par page (Format Compact)',
      desc: 'Idéal pour les grilles Doux ou Classique',
    },
  ]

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

  // Generate up to 8 preview puzzles live so preview stays ultra-responsive even on 30-page booklets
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
      feedbackText.value = `Cahier PDF prêt (${booklet.puzzlePages} page(s) de grilles + ${booklet.solutionPages} page(s) de solutions) !`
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
      feedbackText.value = 'Ouverture du PDF pour impression...'
      feedbackSnackbar.value = true
    } finally {
      isGeneratingPdf.value = false
    }
  }
</script>

<template>
  <v-container class="py-6" style="max-width: 1340px;">
    <div class="mb-6">
      <h1 class="text-h4 font-weight-bold mb-1">
        Cahier PDF à Imprimer
      </h1>

      <p class="text-body-1 text-medium-emphasis">
        Générez un livret sur-mesure d'équations croisées (nombres et opérateurs à trouver) avec tous les corrigés regroupés à la fin du document.
      </p>
    </div>

    <v-row>
      <!-- Panneau de configuration du PDF -->
      <v-col cols="12" lg="4" md="5">
        <v-card border class="pa-5" elevation="1" rounded="xl">
          <div class="text-h6 font-weight-bold mb-4">
            Paramètres du cahier
          </div>

          <v-text-field
            v-model="title"
            class="mb-3"
            color="primary"
            data-testid="pdf-title-input"
            density="comfortable"
            label="Titre imprimé en haut des pages"
            prepend-inner-icon="mdi-format-title"
            variant="outlined"
          />

          <div class="text-caption font-weight-bold text-medium-emphasis mb-2">
            NOMBRE DE PAGES DE PUZZLES (HORS SOLUTIONS)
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
              {{ count }} {{ count > 1 ? 'pages' : 'page' }}
            </v-btn>
          </div>

          <v-text-field
            v-model.number="puzzlePageCount"
            class="mb-3"
            color="primary"
            data-testid="pdf-pages-input"
            density="comfortable"
            hint="De 1 à 30 pages de grilles (+ page finale de solutions automatique)"
            label="Nombre exact de pages de puzzles"
            max="30"
            min="1"
            persistent-hint
            type="number"
            variant="outlined"
          />

          <div class="text-caption font-weight-bold text-medium-emphasis mt-4 mb-2">
            TAILLE &amp; DISPOSITION PAR PAGE A4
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
            label="Difficulté des grilles"
            variant="outlined"
          />

          <div class="text-caption font-weight-bold text-medium-emphasis mb-2">
            RÈGLE DE PRIORITÉ IMPRIMÉE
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
              × et ÷ d'abord
            </v-btn>

            <v-btn class="flex-1-1" data-testid="pdf-prec-sequential" size="small" value="sequential">
              Gauche → Droite
            </v-btn>
          </v-btn-toggle>

          <v-switch
            v-model="showNumberBank"
            color="primary"
            density="compact"
            hide-details
            label="Imprimer la réserve des nombres à cocher sous chaque grille"
          />

          <!-- Résumé clair du document généré -->
          <v-sheet
            border
            class="pa-3 rounded-lg my-4"
            color="surface-light"
            data-testid="pdf-summary-box"
          >
            <div class="text-body-2 font-weight-bold mb-1">
              Récapitulatif du PDF A4 :
            </div>

            <ul class="text-body-2 pl-4 text-medium-emphasis">
              <li>
                <strong>{{ totalPuzzleCount }}</strong> grille{{ totalPuzzleCount > 1 ? 's' : '' }} sur
                <strong>{{ clampedPages }}</strong> page{{ clampedPages > 1 ? 's' : '' }}
              </li>

              <li>
                <strong>{{ estimatedSolutionPages }}</strong>
                {{ estimatedSolutionPages > 1 ? 'dernières pages dédiées' : 'dernière page dédiée' }}
                aux <strong>solutions complètes</strong>
              </li>

              <li>
                Total à imprimer : <strong>{{ clampedPages + estimatedSolutionPages }} pages A4</strong>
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
            Télécharger le Cahier PDF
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
              Imprimer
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
              Mélanger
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
            <strong>{{ lastGeneratedInfo.filename }}</strong> généré
            ({{ lastGeneratedInfo.puzzlePages }} p. puzzles + {{ lastGeneratedInfo.solutionPages }} p. solutions).
          </v-alert>
        </v-card>
      </v-col>

      <!-- Aperçu visuel en direct des grilles & solutions -->
      <v-col cols="12" lg="8" md="7">
        <v-card border class="pa-5" elevation="1" rounded="xl">
          <div class="d-flex flex-wrap align-center justify-space-between ga-3 mb-4">
            <div>
              <div class="text-h6 font-weight-bold">
                Aperçu avant impression
              </div>

              <div class="text-caption text-medium-emphasis">
                Série {{ baseSeed }} · Vectoriel haute netteté 600 DPI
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
                Grilles à remplir
              </v-btn>

              <v-btn data-testid="preview-tab-solutions" size="small" value="solutions">
                Solutions (fin de PDF)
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
                    {{ previewTab === 'solutions' ? `Solution n°${idx + 1}` : `Grille n°${idx + 1}` }}
                  </span>

                  <v-chip
                    :color="DIFFICULTY_META[puz.difficulty].color"
                    size="x-small"
                    variant="tonal"
                  >
                    {{ DIFFICULTY_META[puz.difficulty].label }}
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
                  <strong>Nombres à placer :</strong>
                  {{ puz.numberBank.join(' · ') }}
                </div>
              </v-sheet>
            </v-col>
          </v-row>

          <div
            v-if="totalPuzzleCount > previewPuzzles.length"
            class="text-center text-body-2 text-medium-emphasis mt-4"
          >
            Aperçu des {{ previewPuzzles.length }} premières grilles sur les
            <strong>{{ totalPuzzleCount }}</strong> qui seront incluses dans le fichier PDF complet.
          </div>
        </v-card>
      </v-col>
    </v-row>

    <v-snackbar v-model="feedbackSnackbar" color="success" timeout="4000">
      {{ feedbackText }}
    </v-snackbar>
  </v-container>
</template>
