import type {
  CrossmathPuzzle,
  DifficultyLevel,
  GridCell,
  HintSuggestion,
  OperatorSymbol,
  PrecedenceMode,
} from '@/engine/types'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import {
  checkEquationStatus,
  createDailySeed,
  createRandomSeed,
  generatePuzzle,
  isPuzzleSolved,
} from '@/engine/generator'
import { computeSmartHint } from '@/engine/solver'

export type ZoomComfort = 'normal' | 'large' | 'xlarge'

export interface PlayerStats {
  totalSolved: number
  solvedByDifficulty: Record<DifficultyLevel, number>
  dailyDatesSolved: string[]
}

interface SavedSessionPayload {
  seed: string
  difficulty: DifficultyLevel
  precedence: PrecedenceMode
  isDailyMode: boolean
  userValues: Record<string, string>
  elapsedSeconds: number
  isSolved: boolean
}

interface SavedPrefsPayload {
  difficulty: DifficultyLevel
  precedence: PrecedenceMode
  zoomLevel: ZoomComfort
  showNumberBank: boolean
  showTimer: boolean
  liveValidation: boolean
}

const SESSION_STORAGE_KEY = 'equacroisees_session_v1'
const PREFS_STORAGE_KEY = 'equacroisees_prefs_v1'
const STATS_STORAGE_KEY = 'equacroisees_stats_v1'

function loadPrefs (): SavedPrefsPayload {
  const defaults: SavedPrefsPayload = {
    difficulty: 'easy',
    precedence: 'standard',
    zoomLevel: 'large',
    showNumberBank: true,
    showTimer: true,
    liveValidation: true,
  }
  if (typeof window === 'undefined') {
    return defaults
  }
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY)
    if (!raw) {
      return defaults
    }
    const parsed = JSON.parse(raw) as Partial<SavedPrefsPayload>
    return {
      difficulty: parsed.difficulty ?? defaults.difficulty,
      precedence: parsed.precedence ?? defaults.precedence,
      zoomLevel: parsed.zoomLevel ?? defaults.zoomLevel,
      showNumberBank: parsed.showNumberBank ?? defaults.showNumberBank,
      showTimer: parsed.showTimer ?? defaults.showTimer,
      liveValidation: parsed.liveValidation ?? defaults.liveValidation,
    }
  } catch {
    return defaults
  }
}

function loadStats (): PlayerStats {
  const defaults: PlayerStats = {
    totalSolved: 0,
    solvedByDifficulty: {
      easy: 0,
      medium: 0,
      hard: 0,
      expert: 0,
    },
    dailyDatesSolved: [],
  }
  if (typeof window === 'undefined') {
    return defaults
  }
  try {
    const raw = localStorage.getItem(STATS_STORAGE_KEY)
    if (!raw) {
      return defaults
    }
    const parsed = JSON.parse(raw) as Partial<PlayerStats>
    return {
      totalSolved: parsed.totalSolved ?? 0,
      solvedByDifficulty: {
        easy: parsed.solvedByDifficulty?.easy ?? 0,
        medium: parsed.solvedByDifficulty?.medium ?? 0,
        hard: parsed.solvedByDifficulty?.hard ?? 0,
        expert: parsed.solvedByDifficulty?.expert ?? 0,
      },
      dailyDatesSolved: Array.isArray(parsed.dailyDatesSolved) ? parsed.dailyDatesSolved : [],
    }
  } catch {
    return defaults
  }
}

export const useGameStore = defineStore('game', () => {
  const initialPrefs = loadPrefs()

  const difficulty = ref<DifficultyLevel>(initialPrefs.difficulty)
  const precedence = ref<PrecedenceMode>(initialPrefs.precedence)
  const zoomLevel = ref<ZoomComfort>(initialPrefs.zoomLevel)
  const showNumberBank = ref<boolean>(initialPrefs.showNumberBank)
  const showTimer = ref<boolean>(initialPrefs.showTimer)
  const liveValidation = ref<boolean>(initialPrefs.liveValidation)

  const isDailyMode = ref<boolean>(false)
  const puzzle = ref<CrossmathPuzzle>(
    generatePuzzle({
      difficulty: initialPrefs.difficulty,
      precedence: initialPrefs.precedence,
      seed: createRandomSeed(),
    }),
  )
  const userValues = ref<Record<string, string>>({})
  const selectedCellKey = ref<string | null>(null)
  const undoStack = ref<Array<Record<string, string>>>([])
  const redoStack = ref<Array<Record<string, string>>>([])
  const elapsedSeconds = ref<number>(0)
  const isSolved = ref<boolean>(false)

  const activeHint = ref<HintSuggestion | null>(null)
  const checkedErrors = ref<Record<string, boolean>>({})
  const statusBanner = ref<{ text: string, color: 'info' | 'success' | 'warning' | 'error' } | null>(null)
  const stats = ref<PlayerStats>(loadStats())

  function persistPrefs (): void {
    if (typeof window === 'undefined') {
      return
    }
    const payload: SavedPrefsPayload = {
      difficulty: difficulty.value,
      precedence: precedence.value,
      zoomLevel: zoomLevel.value,
      showNumberBank: showNumberBank.value,
      showTimer: showTimer.value,
      liveValidation: liveValidation.value,
    }
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(payload))
  }

  function persistSession (): void {
    if (typeof window === 'undefined') {
      return
    }
    const payload: SavedSessionPayload = {
      seed: puzzle.value.seed,
      difficulty: puzzle.value.difficulty,
      precedence: puzzle.value.precedence,
      isDailyMode: isDailyMode.value,
      userValues: userValues.value,
      elapsedSeconds: elapsedSeconds.value,
      isSolved: isSolved.value,
    }
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(payload))
  }

  function persistStats (): void {
    if (typeof window === 'undefined') {
      return
    }
    localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats.value))
  }

  function findFirstHiddenCellKey (p: CrossmathPuzzle): string | null {
    for (const row of p.cells) {
      for (const cell of row) {
        if (cell.hidden) {
          return cell.key
        }
      }
    }
    return null
  }

  function recordVictoryIfNeeded (): void {
    if (isSolved.value) {
      return
    }
    if (!isPuzzleSolved(puzzle.value, userValues.value)) {
      return
    }
    isSolved.value = true
    activeHint.value = null
    checkedErrors.value = {}
    statusBanner.value = null

    stats.value.totalSolved += 1
    stats.value.solvedByDifficulty[puzzle.value.difficulty] += 1

    if (isDailyMode.value) {
      const today = new Date().toISOString().slice(0, 10)
      if (!stats.value.dailyDatesSolved.includes(today)) {
        stats.value.dailyDatesSolved.push(today)
      }
    }

    persistStats()
    persistSession()
  }

  function startNewGame (options?: {
    difficulty?: DifficultyLevel
    precedence?: PrecedenceMode
    seed?: string
    daily?: boolean
  }): void {
    const nextDiff = options?.difficulty ?? difficulty.value
    const nextPrec = options?.precedence ?? precedence.value
    const daily = options?.daily ?? false
    const nextSeed = options?.seed ?? (
      daily
        ? createDailySeed(undefined, nextDiff, nextPrec)
        : createRandomSeed()
    )

    difficulty.value = nextDiff
    precedence.value = nextPrec
    isDailyMode.value = daily

    const generated = generatePuzzle({
      difficulty: nextDiff,
      precedence: nextPrec,
      seed: nextSeed,
    })

    puzzle.value = generated
    userValues.value = {}
    undoStack.value = []
    redoStack.value = []
    elapsedSeconds.value = 0
    isSolved.value = false
    activeHint.value = null
    checkedErrors.value = {}
    statusBanner.value = null
    selectedCellKey.value = findFirstHiddenCellKey(generated)

    persistPrefs()
    persistSession()
  }

  function restoreOrInit (queryParams?: {
    seed?: string
    difficulty?: string
    precedence?: string
  }): void {
    const validDiffs: Set<DifficultyLevel> = new Set(['easy', 'medium', 'hard', 'expert'])
    const validPrecs: Set<PrecedenceMode> = new Set(['standard', 'sequential'])

    if (queryParams?.seed) {
      const qDiff = validDiffs.has(queryParams.difficulty as DifficultyLevel)
        ? (queryParams.difficulty as DifficultyLevel)
        : difficulty.value
      const qPrec = validPrecs.has(queryParams.precedence as PrecedenceMode)
        ? (queryParams.precedence as PrecedenceMode)
        : precedence.value
      startNewGame({
        difficulty: qDiff,
        precedence: qPrec,
        seed: queryParams.seed,
        daily: queryParams.seed.startsWith('JOUR-'),
      })
      return
    }

    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem(SESSION_STORAGE_KEY)
        if (raw) {
          const saved = JSON.parse(raw) as SavedSessionPayload
          if (
            saved.seed
            && validDiffs.has(saved.difficulty)
            && validPrecs.has(saved.precedence)
          ) {
            difficulty.value = saved.difficulty
            precedence.value = saved.precedence
            isDailyMode.value = Boolean(saved.isDailyMode)
            puzzle.value = generatePuzzle({
              difficulty: saved.difficulty,
              precedence: saved.precedence,
              seed: saved.seed,
            })
            userValues.value = saved.userValues ?? {}
            elapsedSeconds.value = saved.elapsedSeconds ?? 0
            isSolved.value = Boolean(saved.isSolved) || isPuzzleSolved(puzzle.value, userValues.value)
            selectedCellKey.value = findFirstHiddenCellKey(puzzle.value)
            return
          }
        }
      } catch {
        // Fallback to fresh game
      }
    }

    startNewGame()
  }

  const selectedCell = computed<GridCell | null>(() => {
    if (!selectedCellKey.value) {
      return null
    }
    const parts = selectedCellKey.value.split(',')
    const r = Number(parts[0])
    const c = Number(parts[1])
    return puzzle.value.cells[r]?.[c] ?? null
  })

  const hiddenCellsList = computed<GridCell[]>(() => {
    return puzzle.value.cells.flat().filter(c => c.hidden)
  })

  const filledCount = computed<number>(() => {
    return hiddenCellsList.value.filter(c => (userValues.value[c.key] ?? '').trim() !== '').length
  })

  const totalHiddenCount = computed<number>(() => hiddenCellsList.value.length)

  const progressPercent = computed<number>(() => {
    if (totalHiddenCount.value === 0) {
      return 100
    }
    return Math.round((filledCount.value / totalHiddenCount.value) * 100)
  })

  const equationStatuses = computed<Record<string, 'incomplete' | 'valid' | 'invalid'>>(() => {
    const map: Record<string, 'incomplete' | 'valid' | 'invalid'> = {}
    for (const eq of puzzle.value.equations) {
      map[eq.id] = checkEquationStatus(puzzle.value, eq, userValues.value)
    }
    return map
  })

  const cellHighlightState = computed<Record<string, {
    inValidEquation: boolean
    inInvalidEquation: boolean
    inHintEquation: boolean
  }>>(() => {
    const result: Record<string, {
      inValidEquation: boolean
      inInvalidEquation: boolean
      inHintEquation: boolean
    }> = {}

    for (const eq of puzzle.value.equations) {
      const status = equationStatuses.value[eq.id]
      const isHintEq = activeHint.value?.equationId === eq.id
      const coords: Array<[number, number]> = [
        ...eq.operandCoords,
        ...eq.operatorCoords,
        eq.equalsCoord,
        eq.resultCoord,
      ]
      for (const [r, c] of coords) {
        const key = `${r},${c}`
        const prev = result[key] ?? {
          inValidEquation: false,
          inInvalidEquation: false,
          inHintEquation: false,
        }
        if (liveValidation.value && status === 'valid') {
          prev.inValidEquation = true
        }
        if (liveValidation.value && status === 'invalid') {
          prev.inInvalidEquation = true
        }
        if (isHintEq) {
          prev.inHintEquation = true
        }
        result[key] = prev
      }
    }

    return result
  })

  const numberBankItems = computed<Array<{ index: number, value: number, used: boolean }>>(() => {
    const usedCounts = new Map<number, number>()
    for (const cell of hiddenCellsList.value) {
      if (cell.kind !== 'number') {
        continue
      }
      const raw = (userValues.value[cell.key] ?? '').trim()
      if (/^\d+$/.test(raw)) {
        const num = Number(raw)
        usedCounts.set(num, (usedCounts.get(num) ?? 0) + 1)
      }
    }

    return puzzle.value.numberBank.map((val, index) => {
      const countLeft = usedCounts.get(val) ?? 0
      if (countLeft > 0) {
        usedCounts.set(val, countLeft - 1)
        return { index, value: val, used: true }
      }
      return { index, value: val, used: false }
    })
  })

  function pushUndoSnapshot (): void {
    undoStack.value.push({ ...userValues.value })
    if (undoStack.value.length > 80) {
      undoStack.value.shift()
    }
    redoStack.value = []
  }

  function setCellValue (key: string, nextValue: string): void {
    if (isSolved.value) {
      return
    }
    const prev = userValues.value[key] ?? ''
    if (prev === nextValue) {
      return
    }
    pushUndoSnapshot()
    const copy = { ...userValues.value }
    if (nextValue === '') {
      delete copy[key]
    } else {
      copy[key] = nextValue
    }
    userValues.value = copy

    if (checkedErrors.value[key]) {
      const errCopy = { ...checkedErrors.value }
      delete errCopy[key]
      checkedErrors.value = errCopy
    }
    statusBanner.value = null
    persistSession()
    recordVictoryIfNeeded()
  }

  function selectCell (row: number, col: number): void {
    const cell = puzzle.value.cells[row]?.[col]
    if (!cell || !cell.hidden) {
      return
    }
    selectedCellKey.value = cell.key
  }

  function advanceToNextEmptyCell (): void {
    if (!selectedCell.value) {
      return
    }
    const list = hiddenCellsList.value
    const curIdx = list.findIndex(c => c.key === selectedCell.value?.key)
    if (curIdx === -1) {
      return
    }
    for (let offset = 1; offset < list.length; offset++) {
      const candidate = list[(curIdx + offset) % list.length]!
      if (!(userValues.value[candidate.key] ?? '').trim()) {
        selectedCellKey.value = candidate.key
        return
      }
    }
  }

  function moveSelection (dRow: number, dCol: number): void {
    const cur = selectedCell.value
    if (!cur) {
      selectedCellKey.value = findFirstHiddenCellKey(puzzle.value)
      return
    }

    // Step along direction first
    let r = cur.row + dRow
    let c = cur.col + dCol
    while (r >= 0 && r < puzzle.value.rows && c >= 0 && c < puzzle.value.cols) {
      const cand = puzzle.value.cells[r]?.[c]
      if (cand?.hidden) {
        selectedCellKey.value = cand.key
        return
      }
      r += dRow
      c += dCol
    }

    // Fallback: closest hidden cell in the requested half-plane
    let bestCell: GridCell | null = null
    let bestDist = Number.POSITIVE_INFINITY
    for (const cand of hiddenCellsList.value) {
      if (cand.key === cur.key) {
        continue
      }
      const dr = cand.row - cur.row
      const dc = cand.col - cur.col
      const dot = dr * dRow + dc * dCol
      if (dot <= 0) {
        continue
      }
      const dist = Math.abs(dr) + Math.abs(dc) + (dRow === 0 ? Math.abs(dr) * 2 : Math.abs(dc) * 2)
      if (dist < bestDist) {
        bestDist = dist
        bestCell = cand
      }
    }
    if (bestCell) {
      selectedCellKey.value = bestCell.key
    }
  }

  function inputDigit (digit: string): void {
    if (!/^\d$/.test(digit)) {
      return
    }
    let target = selectedCell.value
    if (!target || target.kind !== 'number') {
      // Automatically jump to first empty number cell if an operator cell was selected
      const emptyNum = hiddenCellsList.value.find(
        c => c.kind === 'number' && !(userValues.value[c.key] ?? '').trim(),
      ) ?? hiddenCellsList.value.find(c => c.kind === 'number')
      if (!emptyNum) {
        return
      }
      selectedCellKey.value = emptyNum.key
      target = emptyNum
    }

    const cur = userValues.value[target.key] ?? ''
    if (cur === '' || cur === '0') {
      if (digit === '0') {
        return
      }
      setCellValue(target.key, digit)
      return
    }
    if (cur.length === 1) {
      setCellValue(target.key, `${cur}${digit}`)
      return
    }
    // Replace 2-digit number with fresh digit
    if (digit !== '0') {
      setCellValue(target.key, digit)
    }
  }

  function inputFullNumber (num: number): void {
    let target = selectedCell.value
    if (!target || target.kind !== 'number') {
      const emptyNum = hiddenCellsList.value.find(
        c => c.kind === 'number' && !(userValues.value[c.key] ?? '').trim(),
      ) ?? hiddenCellsList.value.find(c => c.kind === 'number')
      if (!emptyNum) {
        return
      }
      selectedCellKey.value = emptyNum.key
      target = emptyNum
    }
    setCellValue(target.key, String(num))
    if (!isSolved.value) {
      advanceToNextEmptyCell()
    }
  }

  function inputOperator (op: OperatorSymbol): void {
    let target = selectedCell.value
    if (!target || target.kind !== 'operator') {
      const emptyOp = hiddenCellsList.value.find(
        c => c.kind === 'operator' && !(userValues.value[c.key] ?? '').trim(),
      ) ?? hiddenCellsList.value.find(c => c.kind === 'operator')
      if (!emptyOp) {
        return
      }
      selectedCellKey.value = emptyOp.key
      target = emptyOp
    }
    setCellValue(target.key, op)
    if (!isSolved.value) {
      advanceToNextEmptyCell()
    }
  }

  function backspaceCell (): void {
    const target = selectedCell.value
    if (!target) {
      return
    }
    const cur = userValues.value[target.key] ?? ''
    if (!cur) {
      return
    }
    if (target.kind === 'number' && cur.length > 1) {
      setCellValue(target.key, cur.slice(0, -1))
    } else {
      setCellValue(target.key, '')
    }
  }

  function clearSelectedCell (): void {
    const target = selectedCell.value
    if (!target) {
      return
    }
    setCellValue(target.key, '')
  }

  function undo (): void {
    if (undoStack.value.length === 0 || isSolved.value) {
      return
    }
    const prev = undoStack.value.pop()!
    redoStack.value.push({ ...userValues.value })
    userValues.value = prev
    checkedErrors.value = {}
    persistSession()
  }

  function redo (): void {
    if (redoStack.value.length === 0 || isSolved.value) {
      return
    }
    const next = redoStack.value.pop()!
    undoStack.value.push({ ...userValues.value })
    userValues.value = next
    checkedErrors.value = {}
    persistSession()
    recordVictoryIfNeeded()
  }

  function resetCurrentGrid (): void {
    if (Object.keys(userValues.value).length > 0 && !isSolved.value) {
      pushUndoSnapshot()
    }
    userValues.value = {}
    isSolved.value = false
    elapsedSeconds.value = 0
    activeHint.value = null
    checkedErrors.value = {}
    statusBanner.value = null
    selectedCellKey.value = findFirstHiddenCellKey(puzzle.value)
    persistSession()
  }

  function verifyCurrentEntries (): void {
    const errors: Record<string, boolean> = {}
    let filled = 0
    let wrong = 0

    for (const cell of hiddenCellsList.value) {
      const raw = (userValues.value[cell.key] ?? '').trim()
      if (!raw) {
        continue
      }
      filled++
      const expected = cell.kind === 'number'
        ? String(cell.solutionNumber)
        : String(cell.solutionOperator)
      if (raw !== expected) {
        errors[cell.key] = true
        wrong++
      }
    }

    checkedErrors.value = errors

    if (filled === 0) {
      statusBanner.value = {
        text: 'Aucune case n\'est encore remplie. Cliquez sur une case blanche pour commencer !',
        color: 'info',
      }
      return
    }

    statusBanner.value = wrong === 0
      ? {
          text: `Tout est parfaitement exact sur vos ${filled} case${filled > 1 ? 's' : ''} remplie${filled > 1 ? 's' : ''} ! Continuez ainsi.`,
          color: 'success',
        }
      : {
          text: `${wrong} case${wrong > 1 ? 's comportent' : ' comporte'} une erreur (entourée${wrong > 1 ? 's' : ''} en rouge).`,
          color: 'warning',
        }
  }

  function requestHint (): void {
    if (isSolved.value) {
      return
    }
    const suggestion = computeSmartHint(puzzle.value, userValues.value)
    if (!suggestion) {
      return
    }
    activeHint.value = suggestion
    selectedCellKey.value = `${suggestion.targetRow},${suggestion.targetCol}`
  }

  function revealActiveHint (): void {
    if (!activeHint.value || isSolved.value) {
      return
    }
    const key = `${activeHint.value.targetRow},${activeHint.value.targetCol}`
    setCellValue(key, activeHint.value.solutionValue)
    activeHint.value = null
  }

  function dismissHint (): void {
    activeHint.value = null
  }

  function tickTimer (): void {
    if (!isSolved.value) {
      elapsedSeconds.value += 1
      if (elapsedSeconds.value % 10 === 0) {
        persistSession()
      }
    }
  }

  function setZoomLevel (level: ZoomComfort): void {
    zoomLevel.value = level
    persistPrefs()
  }

  function setPrecedence (nextPrecedence: PrecedenceMode): void {
    if (precedence.value === nextPrecedence) {
      return
    }
    startNewGame({
      difficulty: difficulty.value,
      precedence: nextPrecedence,
      daily: isDailyMode.value,
    })
  }

  function toggleNumberBank (): void {
    showNumberBank.value = !showNumberBank.value
    persistPrefs()
  }

  function toggleTimer (): void {
    showTimer.value = !showTimer.value
    persistPrefs()
  }

  function toggleLiveValidation (): void {
    liveValidation.value = !liveValidation.value
    persistPrefs()
  }

  return {
    difficulty,
    precedence,
    zoomLevel,
    showNumberBank,
    showTimer,
    liveValidation,
    isDailyMode,
    puzzle,
    userValues,
    selectedCellKey,
    selectedCell,
    hiddenCellsList,
    filledCount,
    totalHiddenCount,
    progressPercent,
    equationStatuses,
    cellHighlightState,
    numberBankItems,
    undoStack,
    redoStack,
    elapsedSeconds,
    isSolved,
    activeHint,
    checkedErrors,
    statusBanner,
    stats,
    startNewGame,
    restoreOrInit,
    selectCell,
    moveSelection,
    inputDigit,
    inputFullNumber,
    inputOperator,
    backspaceCell,
    clearSelectedCell,
    undo,
    redo,
    resetCurrentGrid,
    verifyCurrentEntries,
    requestHint,
    revealActiveHint,
    dismissHint,
    tickTimer,
    setZoomLevel,
    setPrecedence,
    toggleNumberBank,
    toggleTimer,
    toggleLiveValidation,
  }
})
