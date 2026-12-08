import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { useGameStore } from '../gameStore'

describe('Game Pinia Store', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('initializes a puzzle, supports digit/operator inputs, undo/redo, and detects victory', () => {
    const store = useGameStore()
    store.startNewGame({
      difficulty: 'easy',
      precedence: 'standard',
      seed: 'STORE-SPEC-01',
    })

    expect(store.isSolved).toBe(false)
    expect(store.hiddenCellsList.length).toBeGreaterThan(3)

    // Test filling one number cell and undoing/redoing
    const firstNum = store.hiddenCellsList.find(c => c.kind === 'number')!
    store.selectCell(firstNum.row, firstNum.col)
    store.inputDigit('9')
    expect(store.userValues[firstNum.key]).toBe('9')

    store.undo()
    expect(store.userValues[firstNum.key]).toBeUndefined()

    store.redo()
    expect(store.userValues[firstNum.key]).toBe('9')

    // Solve every hidden cell using hints/solutions and verify victory triggers
    for (const cell of store.hiddenCellsList) {
      store.selectCell(cell.row, cell.col)
      if (cell.kind === 'number') {
        store.inputFullNumber(cell.solutionNumber!)
      } else if (cell.kind === 'operator') {
        store.inputOperator(cell.solutionOperator!)
      }
    }

    expect(store.isSolved).toBe(true)
    expect(store.stats.totalSolved).toBe(1)
  })
})
