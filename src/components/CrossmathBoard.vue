<script setup lang="ts">
  import type { CrossmathPuzzle, GridCell } from '@/engine/types'
  import type { ZoomComfort } from '@/stores/gameStore'
  import { computed } from 'vue'
  import { useI18n } from 'vue-i18n'

  const props = withDefaults(defineProps<{
    puzzle: CrossmathPuzzle
    userValues?: Record<string, string>
    selectedCellKey?: string | null
    checkedErrors?: Record<string, boolean>
    cellHighlights?: Record<string, {
      inValidEquation: boolean
      inInvalidEquation: boolean
      inHintEquation: boolean
    }>
    interactive?: boolean
    showSolution?: boolean
    zoom?: ZoomComfort
  }>(), {
    userValues: () => ({}),
    selectedCellKey: null,
    checkedErrors: () => ({}),
    cellHighlights: () => ({}),
    interactive: true,
    showSolution: false,
    zoom: 'large',
  })

  const emit = defineEmits<{
    'select-cell': [row: number, col: number]
  }>()

  const { t } = useI18n()

  const baseCellPx = computed<number>(() => {
    if (!props.interactive) {
      if (props.puzzle.cols >= 11) return 32
      if (props.puzzle.cols >= 9) return 36
      return 42
    }

    const scale = props.zoom === 'xlarge' ? 1.18 : (props.zoom === 'large' ? 1.05 : 0.92)
    if (props.puzzle.cols >= 11) {
      return Math.round(48 * scale)
    }
    if (props.puzzle.cols >= 9) {
      return Math.round(56 * scale)
    }
    if (props.puzzle.cols >= 7) {
      return Math.round(64 * scale)
    }
    return Math.round(74 * scale)
  })

  const boardStyle = computed(() => ({
    '--cell-size': `${baseCellPx.value}px`,
    '--cell-font': `${Math.round(baseCellPx.value * 0.42)}px`,
    'gridTemplateColumns': `repeat(${props.puzzle.cols}, var(--cell-size))`,
    'gridTemplateRows': `repeat(${props.puzzle.rows}, var(--cell-size))`,
  }))

  function displayValue (cell: GridCell): string {
    if (cell.kind === 'equals') {
      return '='
    }
    if (cell.kind === 'empty') {
      return ''
    }
    if (!cell.hidden || props.showSolution) {
      return cell.kind === 'number'
        ? String(cell.solutionNumber ?? '')
        : String(cell.solutionOperator ?? '')
    }
    return props.userValues[cell.key] ?? ''
  }

  function onCellClick (cell: GridCell): void {
    if (!props.interactive || !cell.hidden) {
      return
    }
    emit('select-cell', cell.row, cell.col)
  }

  function getCellClasses (cell: GridCell): Record<string, boolean> {
    const hl = props.cellHighlights[cell.key]
    const isSelected = props.interactive && props.selectedCellKey === cell.key
    const hasError = Boolean(props.checkedErrors[cell.key]) || Boolean(hl?.inInvalidEquation && cell.hidden)
    return {
      'cm-cell--empty': cell.kind === 'empty',
      'cm-cell--equals': cell.kind === 'equals',
      'cm-cell--number': cell.kind === 'number',
      'cm-cell--operator': cell.kind === 'operator',
      'cm-cell--clue': (cell.kind === 'number' || cell.kind === 'operator') && !cell.hidden,
      'cm-cell--playable': (cell.kind === 'number' || cell.kind === 'operator') && cell.hidden && props.interactive,
      'cm-cell--preview-blank': (cell.kind === 'number' || cell.kind === 'operator') && cell.hidden && !props.interactive && !props.showSolution,
      'cm-cell--preview-solved': (cell.kind === 'number' || cell.kind === 'operator') && cell.hidden && props.showSolution,
      'cm-cell--selected': isSelected,
      'cm-cell--valid': Boolean(hl?.inValidEquation) && !hasError,
      'cm-cell--error': hasError,
      'cm-cell--hint': Boolean(hl?.inHintEquation),
      'cm-cell--filled': cell.hidden && displayValue(cell) !== '',
    }
  }
</script>

<template>
  <div class="cm-board-scroll">
    <div
      class="cm-board"
      data-testid="crossmath-board"
      role="grid"
      :style="boardStyle"
    >
      <template v-for="row in puzzle.cells" :key="row[0]?.row">
        <div
          v-for="cell in row"
          :key="cell.key"
          :aria-label="t('play.cellAriaLabel', { row: cell.row + 1, col: cell.col + 1 })"
          class="cm-cell"
          :class="getCellClasses(cell)"
          :data-cell-hidden="cell.hidden ? 'true' : 'false'"
          :data-cell-kind="cell.kind"
          :data-testid="`grid-cell-${cell.row}-${cell.col}`"
          :role="cell.hidden && interactive ? 'button' : 'gridcell'"
          :tabindex="cell.hidden && interactive ? 0 : -1"
          @click="onCellClick(cell)"
        >
          <span v-if="displayValue(cell)" class="cm-cell__value">
            {{ displayValue(cell) }}
          </span>

          <span
            v-else-if="cell.hidden && cell.kind === 'operator' && interactive"
            aria-hidden="true"
            class="cm-cell__placeholder"
          >
            ±
          </span>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.cm-board-scroll {
  display: flex;
  justify-content: center;
  overflow-x: auto;
  padding: 8px 4px;
}

.cm-board {
  display: grid;
  gap: 6px;
  user-select: none;
}

.cm-cell {
  display: flex;
  align-items: center;
  justify-content: center;
  width: var(--cell-size);
  height: var(--cell-size);
  font-size: var(--cell-font);
  font-weight: 700;
  line-height: 1;
  transition: transform 0.12s ease, box-shadow 0.12s ease, border-color 0.12s ease;
}

.cm-cell--empty {
  pointer-events: none;
  background: transparent;
}

.cm-cell--equals {
  color: rgb(var(--v-theme-on-surface-variant));
  font-weight: 800;
}

.cm-cell--number {
  border-radius: 12px;
}

.cm-cell--operator {
  border-radius: 9999px;
  transform: scale(0.88);
}

.cm-cell--clue {
  background-color: rgb(var(--v-theme-surface-variant));
  color: rgb(var(--v-theme-on-surface));
  border: 2px solid rgba(var(--v-theme-on-surface), 0.14);
}

.cm-cell--playable,
.cm-cell--preview-blank {
  background-color: rgb(var(--v-theme-surface));
  color: rgb(var(--v-theme-primary));
  border: 2.5px solid rgba(var(--v-theme-on-surface), 0.34);
}

.cm-cell--operator.cm-cell--playable,
.cm-cell--operator.cm-cell--preview-blank {
  border-style: dashed;
  border-color: rgb(var(--v-theme-primary));
}

.cm-cell--operator.cm-cell--filled {
  border-style: solid;
}

.cm-cell--playable {
  cursor: pointer;
}

.cm-cell--playable:hover {
  border-color: rgb(var(--v-theme-primary));
  box-shadow: 0 2px 8px rgba(var(--v-theme-primary), 0.18);
}

.cm-cell--preview-solved {
  background-color: rgba(var(--v-theme-success), 0.16);
  color: rgb(var(--v-theme-success));
  border: 2px solid rgb(var(--v-theme-success));
}

.cm-cell--valid {
  background-color: rgba(var(--v-theme-success), 0.12);
  border-color: rgba(var(--v-theme-success), 0.65);
}

.cm-cell--hint {
  box-shadow: 0 0 0 3px rgba(var(--v-theme-warning), 0.45);
}

.cm-cell--error {
  background-color: rgba(var(--v-theme-error), 0.12);
  border-color: rgb(var(--v-theme-error)) !important;
  color: rgb(var(--v-theme-error));
}

.cm-cell--selected {
  border-style: solid !important;
  border-color: rgb(var(--v-theme-primary)) !important;
  box-shadow: 0 0 0 4px rgba(var(--v-theme-primary), 0.28) !important;
  z-index: 2;
}

.cm-cell--operator.cm-cell--selected {
  transform: scale(0.94);
}

.cm-cell__placeholder {
  font-size: calc(var(--cell-font) * 0.72);
  font-weight: 600;
  opacity: 0.35;
  color: rgb(var(--v-theme-primary));
}

@media (max-width: 600px) {
  .cm-board {
    gap: 4px;
  }
}
</style>
