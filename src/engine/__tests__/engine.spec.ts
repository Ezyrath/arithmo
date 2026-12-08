import type { DifficultyLevel, PrecedenceMode } from '../types'
import { describe, expect, it } from 'vitest'
import {
  checkEquationStatus,
  createDailySeed,
  generatePuzzle,
  isPuzzleSolved,
} from '../generator'
import { applyOperator, evaluateEquation, normalizeOperatorInput } from '../math'
import { analyzePuzzleSolvability, computeSmartHint } from '../solver'

describe('Math Evaluation & Precedence Rules', () => {
  it('evaluates standard PEMDAS vs sequential reading order accurately', () => {
    // 2 + 3 × 4 -> 14 in standard, 20 in sequential
    expect(evaluateEquation([2, 3, 4], ['+', '×'], 'standard')).toBe(14)
    expect(evaluateEquation([2, 3, 4], ['+', '×'], 'sequential')).toBe(20)

    // 18 - 12 ÷ 3 -> 14 in standard, 2 in sequential
    expect(evaluateEquation([18, 12, 3], ['-', '÷'], 'standard')).toBe(14)
    expect(evaluateEquation([18, 12, 3], ['-', '÷'], 'sequential')).toBe(2)
  })

  it('rejects non-exact divisions and negative intermediate subtractions', () => {
    expect(applyOperator(7, '÷', 2)).toBeNull()
    expect(applyOperator(5, '÷', 0)).toBeNull()
    expect(applyOperator(3, '-', 7)).toBeNull()
    // 3 - 5 + 10 -> negative intermediate (3 - 5 = -2) rejected
    expect(evaluateEquation([3, 5, 10], ['-', '+'], 'standard')).toBeNull()
  })

  it('normalizes keyboard operator shortcuts cleanly', () => {
    expect(normalizeOperatorInput('+')).toBe('+')
    expect(normalizeOperatorInput('-')).toBe('-')
    expect(normalizeOperatorInput('−')).toBe('-')
    expect(normalizeOperatorInput('*')).toBe('×')
    expect(normalizeOperatorInput('x')).toBe('×')
    expect(normalizeOperatorInput('/')).toBe('÷')
    expect(normalizeOperatorInput(':')).toBe('÷')
    expect(normalizeOperatorInput('?')).toBeNull()
  })
})

describe('Puzzle Generator & Uniqueness Solver', () => {
  const difficulties: DifficultyLevel[] = ['easy', 'medium', 'hard', 'expert']
  const precedences: PrecedenceMode[] = ['standard', 'sequential']

  for (const difficulty of difficulties) {
    for (const precedence of precedences) {
      it(`generates valid, uniquely solvable ${difficulty} puzzles in ${precedence} mode with both hidden numbers and operators`, () => {
        for (let idx = 1; idx <= 15; idx++) {
          const puzzle = generatePuzzle({
            difficulty,
            precedence,
            seed: `UNIT-${difficulty}-${precedence}-${idx}`,
          })

          expect(puzzle.hiddenNumberCount).toBeGreaterThan(0)
          expect(puzzle.hiddenOperatorCount).toBeGreaterThan(0)
          expect(puzzle.numberBank.length).toBe(puzzle.hiddenNumberCount)

          // Verify all ground-truth equations evaluate accurately
          const groundTruthEntries: Record<string, string> = {}
          for (const row of puzzle.cells) {
            for (const cell of row) {
              if (!cell.hidden) {
                continue
              }
              groundTruthEntries[cell.key] = cell.kind === 'number'
                ? String(cell.solutionNumber)
                : String(cell.solutionOperator)
            }
          }

          for (const eq of puzzle.equations) {
            expect(checkEquationStatus(puzzle, eq, groundTruthEntries)).toBe('valid')
          }
          expect(isPuzzleSolved(puzzle, groundTruthEntries)).toBe(true)

          // Independent uniqueness audit over [1..120]
          const analysis = analyzePuzzleSolvability(
            puzzle.cells,
            puzzle.equations,
            puzzle.precedence,
            120,
            2,
            4,
          )
          expect(analysis.solutionCount).toBe(1)
        }
      })
    }
  }

  it('produces deterministic daily puzzles from the same seed', () => {
    const seed = createDailySeed('2026-12-08', 'medium', 'standard')
    const p1 = generatePuzzle({ difficulty: 'medium', precedence: 'standard', seed })
    const p2 = generatePuzzle({ difficulty: 'medium', precedence: 'standard', seed })

    expect(p1.numberBank).toEqual(p2.numberBank)
    expect(p1.hiddenOperatorCount).toBe(p2.hiddenOperatorCount)
    expect(p1.cells.map(r => r.map(c => [c.hidden, c.solutionNumber, c.solutionOperator])))
      .toEqual(p2.cells.map(r => r.map(c => [c.hidden, c.solutionNumber, c.solutionOperator])))
  })

  it('provides actionable smart hints and flags incorrect user entries first', () => {
    const puzzle = generatePuzzle({
      difficulty: 'easy',
      precedence: 'standard',
      seed: 'HINT-CHECK-01',
    })

    const initialHint = computeSmartHint(puzzle, {})
    expect(initialHint).not.toBeNull()
    expect(initialHint!.explanation.length).toBeGreaterThan(15)

    // Introduce an error in a hidden cell and check that the hint warns about it
    const firstHidden = puzzle.cells.flat().find(c => c.hidden)!
    const wrongVal = firstHidden.kind === 'number'
      ? String((firstHidden.solutionNumber ?? 1) + 1)
      : (firstHidden.solutionOperator === '+' ? '-' : '+')

    const errorHint = computeSmartHint(puzzle, { [firstHidden.key]: wrongVal })
    expect(errorHint).not.toBeNull()
    expect(errorHint!.targetRow).toBe(firstHidden.row)
    expect(errorHint!.targetCol).toBe(firstHidden.col)
    expect(errorHint!.reason).toBe('wrong_entry')
    expect(errorHint!.explanation).toContain('incorrecte')
  })
})
