<script setup lang="ts">
  import { computed, onMounted, onUnmounted, ref } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import CrossmathBoard from '@/components/CrossmathBoard.vue'
  import GameKeypad from '@/components/GameKeypad.vue'
  import { normalizeOperatorInput } from '@/engine/math'
  import { DIFFICULTY_META, type DifficultyLevel, type PrecedenceMode } from '@/engine/types'
  import { useGameStore, type ZoomComfort } from '@/stores/gameStore'

  const store = useGameStore()
  const route = useRoute()
  const router = useRouter()

  const shareSnackbar = ref(false)
  const shareMessage = ref('')

  const difficulties: DifficultyLevel[] = ['easy', 'medium', 'hard', 'expert']

  const formattedTime = computed<string>(() => {
    const mins = Math.floor(store.elapsedSeconds / 60)
    const secs = store.elapsedSeconds % 60
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  })

  const currentDiffMeta = computed(() => DIFFICULTY_META[store.puzzle.difficulty])

  let timerHandle: ReturnType<typeof setInterval> | null = null

  function handleKeydown (event: KeyboardEvent): void {
    const target = event.target as HTMLElement | null
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
      return
    }

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
      event.preventDefault()
      if (event.shiftKey) {
        store.redo()
      } else {
        store.undo()
      }
      return
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y') {
      event.preventDefault()
      store.redo()
      return
    }

    if (event.key === 'ArrowRight') {
      event.preventDefault()
      store.moveSelection(0, 1)
      return
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      store.moveSelection(0, -1)
      return
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      store.moveSelection(1, 0)
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      store.moveSelection(-1, 0)
      return
    }

    if (event.key === 'Backspace') {
      event.preventDefault()
      store.backspaceCell()
      return
    }
    if (event.key === 'Delete') {
      event.preventDefault()
      store.clearSelectedCell()
      return
    }

    if (/^\d$/.test(event.key)) {
      event.preventDefault()
      store.inputDigit(event.key)
      return
    }

    const op = normalizeOperatorInput(event.key)
    if (op) {
      event.preventDefault()
      store.inputOperator(op)
    }
  }

  function changeDifficulty (diff: DifficultyLevel): void {
    if (router.currentRoute.value.query.seed) {
      router.replace({ query: {} })
    }
    store.startNewGame({ difficulty: diff, daily: false })
  }

  function launchNewRandomGrid (): void {
    if (router.currentRoute.value.query.seed) {
      router.replace({ query: {} })
    }
    store.startNewGame({ difficulty: store.difficulty, daily: false })
  }

  function launchDailyChallenge (): void {
    if (router.currentRoute.value.query.seed) {
      router.replace({ query: {} })
    }
    store.startNewGame({ difficulty: store.difficulty, daily: true })
  }

  function changePrecedence (mode: PrecedenceMode): void {
    if (router.currentRoute.value.query.seed) {
      router.replace({ query: {} })
    }
    store.setPrecedence(mode)
  }

  async function copyShareLink (): Promise<void> {
    const url = new URL(window.location.origin + window.location.pathname)
    url.searchParams.set('seed', store.puzzle.seed)
    url.searchParams.set('difficulty', store.puzzle.difficulty)
    url.searchParams.set('precedence', store.puzzle.precedence)
    try {
      await navigator.clipboard.writeText(url.toString())
      shareMessage.value = 'Lien de cette grille copié ! Vous pouvez l\'envoyer pour jouer la même grille.'
    } catch {
      shareMessage.value = `Code de grille : ${store.puzzle.seed}`
    }
    shareSnackbar.value = true
  }

  onMounted(() => {
    store.restoreOrInit({
      seed: typeof route.query.seed === 'string' ? route.query.seed : undefined,
      difficulty: typeof route.query.difficulty === 'string' ? route.query.difficulty : undefined,
      precedence: typeof route.query.precedence === 'string' ? route.query.precedence : undefined,
    })
    window.addEventListener('keydown', handleKeydown)
    timerHandle = setInterval(() => {
      store.tickTimer()
    }, 1000)
  })

  onUnmounted(() => {
    window.removeEventListener('keydown', handleKeydown)
    if (timerHandle) {
      clearInterval(timerHandle)
    }
  })

  const zoomOptions: Array<{ value: ZoomComfort, label: string }> = [
    { value: 'normal', label: 'Normale' },
    { value: 'large', label: 'Grande' },
    { value: 'xlarge', label: 'Très grande' },
  ]
</script>

<template>
  <v-container class="py-5" style="max-width: 1340px;">
    <!-- Barre supérieure de sélection du niveau et génération -->
    <v-card border class="pa-4 mb-5" elevation="1" rounded="xl">
      <div class="d-flex flex-wrap align-center justify-space-between ga-3">
        <div class="d-flex flex-wrap align-center ga-2">
          <span class="text-subtitle-2 font-weight-bold text-medium-emphasis mr-1">
            Difficulté :
          </span>

          <v-btn
            v-for="diff in difficulties"
            :key="diff"
            class="font-weight-bold"
            :color="store.difficulty === diff && !store.isDailyMode ? DIFFICULTY_META[diff].color : 'secondary'"
            :data-testid="`difficulty-btn-${diff}`"
            rounded="pill"
            :variant="store.difficulty === diff && !store.isDailyMode ? 'flat' : 'tonal'"
            @click="changeDifficulty(diff)"
          >
            {{ DIFFICULTY_META[diff].shortLabel }}
            <span class="text-caption ml-1 opacity-80">({{ DIFFICULTY_META[diff].gridLabel }})</span>
          </v-btn>
        </div>

        <div class="d-flex flex-wrap align-center ga-2">
          <v-btn
            class="font-weight-bold"
            color="warning"
            data-testid="daily-challenge-btn"
            prepend-icon="mdi-calendar-star"
            rounded="pill"
            :variant="store.isDailyMode ? 'flat' : 'tonal'"
            @click="launchDailyChallenge"
          >
            Grille du Jour
          </v-btn>

          <v-btn
            class="font-weight-bold"
            color="primary"
            data-testid="new-puzzle-btn"
            prepend-icon="mdi-refresh"
            rounded="pill"
            variant="flat"
            @click="launchNewRandomGrid"
          >
            Nouvelle grille
          </v-btn>
        </div>
      </div>
    </v-card>

    <v-row>
      <!-- Colonne Principale : Grille & Indices -->
      <v-col cols="12" lg="8">
        <v-card border class="pa-4 pa-sm-6" elevation="1" rounded="xl">
          <!-- En-tête de la grille active -->
          <div class="d-flex flex-wrap align-center justify-space-between ga-3 mb-3">
            <div class="d-flex flex-wrap align-center ga-2">
              <v-chip
                :color="currentDiffMeta.color"
                data-testid="active-difficulty-chip"
                size="default"
                variant="tonal"
              >
                <strong>{{ store.isDailyMode ? `Défi du Jour · ${currentDiffMeta.shortLabel}` : currentDiffMeta.label }}</strong>
              </v-chip>

              <v-chip
                color="info"
                size="small"
                variant="tonal"
              >
                {{ store.puzzle.hiddenNumberCount }} nombres &amp; {{ store.puzzle.hiddenOperatorCount }} signes à trouver
              </v-chip>
            </div>

            <div class="d-flex align-center ga-2">
              <v-chip
                v-if="store.showTimer"
                color="secondary"
                data-testid="timer-chip"
                prepend-icon="mdi-timer-outline"
                variant="tonal"
              >
                {{ formattedTime }}
              </v-chip>

              <v-btn
                :aria-label="store.showTimer ? 'Masquer le chronomètre' : 'Afficher le chronomètre'"
                color="secondary"
                density="comfortable"
                :icon="store.showTimer ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
                size="small"
                variant="text"
                @click="store.toggleTimer()"
              />

              <v-btn
                color="primary"
                data-testid="share-puzzle-btn"
                prepend-icon="mdi-share-variant"
                rounded="pill"
                size="small"
                variant="tonal"
                @click="copyShareLink"
              >
                Partager ({{ store.puzzle.seed }})
              </v-btn>
            </div>
          </div>

          <!-- Rappel explicite de la règle de calcul active -->
          <v-sheet
            border
            class="pa-3 rounded-lg mb-4 d-flex flex-wrap align-center justify-space-between ga-2"
            color="surface-light"
          >
            <div class="d-flex align-center ga-2">
              <v-icon color="primary" icon="mdi-calculator-variant" />

              <span class="text-body-2" data-testid="precedence-banner">
                <template v-if="store.puzzle.precedence === 'standard'">
                  <strong>Règle active : Priorité mathématique</strong> —
                  les multiplications (<strong>×</strong>) et divisions (<strong>÷</strong>) se calculent avant <strong>+</strong> et <strong>-</strong>.
                </template>

                <template v-else>
                  <strong>Règle active : Ordre de lecture</strong> —
                  calcul étape par étape de gauche à droite et de haut en bas.
                </template>
              </span>
            </div>

            <v-btn-toggle
              color="primary"
              density="compact"
              mandatory
              :model-value="store.precedence"
              rounded="pill"
              variant="outlined"
              @update:model-value="(val: PrecedenceMode) => val && changePrecedence(val)"
            >
              <v-btn data-testid="precedence-standard-btn" size="small" value="standard">
                ×/÷ d'abord
              </v-btn>

              <v-btn data-testid="precedence-sequential-btn" size="small" value="sequential">
                Gauche → Droite
              </v-btn>
            </v-btn-toggle>
          </v-sheet>

          <!-- Barre de progression -->
          <div class="mb-4">
            <div class="d-flex justify-space-between text-caption font-weight-medium text-medium-emphasis mb-1">
              <span>Avancement de la grille</span>
              <span data-testid="progress-label">{{ store.filledCount }} / {{ store.totalHiddenCount }} cases ({{ store.progressPercent }}%)</span>
            </div>

            <v-progress-linear
              color="primary"
              height="8"
              :model-value="store.progressPercent"
              rounded
            />
          </div>

          <!-- Bannière Victoire -->
          <v-alert
            v-if="store.isSolved"
            border="start"
            class="mb-4"
            color="success"
            data-testid="victory-alert"
            icon="mdi-trophy-outline"
            prominent
            rounded="lg"
            variant="tonal"
          >
            <div class="text-h6 font-weight-bold mb-1">
              Bravo ! Toutes les équations croisées sont résolues !
            </div>

            <div class="text-body-2 mb-3">
              Grille terminée en <strong>{{ formattedTime }}</strong>.
              Vous avez désormais résolu <strong>{{ store.stats.totalSolved }}</strong> grille{{ store.stats.totalSolved > 1 ? 's' : '' }} au total.
            </div>

            <div class="d-flex flex-wrap ga-2">
              <v-btn
                color="success"
                data-testid="victory-next-btn"
                prepend-icon="mdi-refresh"
                rounded="pill"
                variant="flat"
                @click="launchNewRandomGrid"
              >
                Jouer une nouvelle grille
              </v-btn>

              <v-btn
                color="primary"
                prepend-icon="mdi-printer-outline"
                rounded="pill"
                to="/imprimer"
                variant="tonal"
              >
                Créer un cahier PDF
              </v-btn>
            </div>
          </v-alert>

          <!-- Bannière Coup de pouce intelligent -->
          <v-alert
            v-if="store.activeHint && !store.isSolved"
            border="start"
            class="mb-4"
            color="warning"
            data-testid="hint-alert"
            icon="mdi-lightbulb-on-outline"
            rounded="lg"
            variant="tonal"
          >
            <div class="text-body-1 font-weight-medium mb-2">
              {{ store.activeHint.explanation }}
            </div>

            <div class="d-flex flex-wrap ga-2">
              <v-btn
                color="warning"
                data-testid="reveal-hint-btn"
                prepend-icon="mdi-check-decagram"
                rounded="pill"
                size="small"
                variant="flat"
                @click="store.revealActiveHint()"
              >
                Révéler cette case ({{ store.activeHint.targetKind === 'operator' ? 'signe' : 'nombre' }})
              </v-btn>

              <v-btn
                color="secondary"
                rounded="pill"
                size="small"
                variant="text"
                @click="store.dismissHint()"
              >
                J'ai compris, fermer
              </v-btn>
            </div>
          </v-alert>

          <!-- Bannière Vérification -->
          <v-alert
            v-if="store.statusBanner && !store.isSolved"
            class="mb-4"
            closable
            :color="store.statusBanner.color"
            data-testid="verify-alert"
            rounded="lg"
            variant="tonal"
            @click:close="store.statusBanner = null"
          >
            {{ store.statusBanner.text }}
          </v-alert>

          <!-- Plateau de jeu interactif -->
          <CrossmathBoard
            :cell-highlights="store.cellHighlightState"
            :checked-errors="store.checkedErrors"
            interactive
            :puzzle="store.puzzle"
            :selected-cell-key="store.selectedCellKey"
            :user-values="store.userValues"
            :zoom="store.zoomLevel"
            @select-cell="store.selectCell"
          />

          <!-- Légende visuelle rapide sous la grille -->
          <div class="d-flex flex-wrap justify-center ga-4 mt-4 text-caption text-medium-emphasis">
            <span class="d-flex align-center ga-1">
              <span class="legend-square" /> Case carrée = Nombre
            </span>

            <span class="d-flex align-center ga-1">
              <span class="legend-circle" /> Case ronde = Opérateur (+, -, ×, ÷)
            </span>
          </div>
        </v-card>
      </v-col>

      <!-- Colonne Latérale : Outils, Clavier & Confort Visuel -->
      <v-col cols="12" lg="4">
        <!-- Barre d'outils d'aide -->
        <v-card border class="pa-4 mb-4" elevation="1" rounded="xl">
          <div class="text-subtitle-1 font-weight-bold mb-3">
            Aides &amp; Actions
          </div>

          <div class="d-grid-tools mb-2">
            <v-btn
              class="font-weight-bold"
              color="warning"
              data-testid="hint-btn"
              :disabled="store.isSolved"
              height="44"
              prepend-icon="mdi-lightbulb-on-outline"
              rounded="lg"
              variant="tonal"
              @click="store.requestHint()"
            >
              Coup de pouce
            </v-btn>

            <v-btn
              class="font-weight-bold"
              color="success"
              data-testid="verify-btn"
              :disabled="store.isSolved"
              height="44"
              prepend-icon="mdi-check-circle-outline"
              rounded="lg"
              variant="tonal"
              @click="store.verifyCurrentEntries()"
            >
              Vérifier
            </v-btn>
          </div>

          <div class="d-flex ga-2">
            <v-btn
              class="flex-1-1"
              color="secondary"
              data-testid="undo-btn"
              :disabled="store.undoStack.length === 0 || store.isSolved"
              prepend-icon="mdi-undo"
              rounded="lg"
              size="small"
              variant="tonal"
              @click="store.undo()"
            >
              Annuler
            </v-btn>

            <v-btn
              class="flex-1-1"
              color="secondary"
              data-testid="redo-btn"
              :disabled="store.redoStack.length === 0 || store.isSolved"
              prepend-icon="mdi-redo"
              rounded="lg"
              size="small"
              variant="tonal"
              @click="store.redo()"
            >
              Rétablir
            </v-btn>

            <v-btn
              class="flex-1-1"
              color="error"
              data-testid="reset-btn"
              prepend-icon="mdi-restart"
              rounded="lg"
              size="small"
              variant="tonal"
              @click="store.resetCurrentGrid()"
            >
              Vider tout
            </v-btn>
          </div>
        </v-card>

        <!-- Clavier adaptatif grand confort -->
        <GameKeypad
          class="mb-4"
          :disabled="store.isSolved"
          :number-bank-items="store.numberBankItems"
          :selected-cell="store.selectedCell"
          :show-number-bank="store.showNumberBank"
          @backspace="store.backspaceCell()"
          @clear="store.clearSelectedCell()"
          @digit="store.inputDigit"
          @full-number="store.inputFullNumber"
          @operator="store.inputOperator"
        />

        <!-- Réglages de confort visuel & Statistiques -->
        <v-card border class="pa-4" elevation="1" rounded="xl">
          <div class="text-subtitle-1 font-weight-bold mb-3">
            Confort visuel &amp; Options
          </div>

          <div class="text-caption font-weight-bold text-medium-emphasis mb-1">
            TAILLE DES CASES
          </div>

          <v-btn-toggle
            class="w-100 mb-3"
            color="primary"
            density="comfortable"
            mandatory
            :model-value="store.zoomLevel"
            rounded="lg"
            variant="outlined"
            @update:model-value="(z: ZoomComfort) => z && store.setZoomLevel(z)"
          >
            <v-btn
              v-for="opt in zoomOptions"
              :key="opt.value"
              class="flex-1-1"
              :data-testid="`zoom-btn-${opt.value}`"
              size="small"
              :value="opt.value"
            >
              {{ opt.label }}
            </v-btn>
          </v-btn-toggle>

          <v-switch
            color="primary"
            data-testid="toggle-bank-switch"
            density="compact"
            hide-details
            label="Afficher la réserve des nombres"
            :model-value="store.showNumberBank"
            @update:model-value="store.toggleNumberBank()"
          />

          <v-switch
            class="mt-1"
            color="success"
            data-testid="toggle-live-switch"
            density="compact"
            hide-details
            label="Colorer les lignes complètes justes"
            :model-value="store.liveValidation"
            @update:model-value="store.toggleLiveValidation()"
          />

          <v-divider class="my-3" />

          <div class="d-flex align-center justify-space-between text-body-2">
            <span class="text-medium-emphasis">Grilles résolues :</span>

            <v-chip color="success" data-testid="total-solved-chip" size="small" variant="tonal">
              <strong>{{ store.stats.totalSolved }}</strong>
            </v-chip>
          </div>
        </v-card>
      </v-col>
    </v-row>

    <v-snackbar v-model="shareSnackbar" color="primary" timeout="3500">
      {{ shareMessage }}
    </v-snackbar>
  </v-container>
</template>

<style scoped>
.d-grid-tools {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.legend-square {
  display: inline-block;
  width: 14px;
  height: 14px;
  border-radius: 3px;
  border: 2px solid currentColor;
}

.legend-circle {
  display: inline-block;
  width: 14px;
  height: 14px;
  border-radius: 9999px;
  border: 2px dashed rgb(var(--v-theme-primary));
}
</style>
