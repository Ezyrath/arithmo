export type OperatorSymbol = '+' | '-' | '×' | '÷'

export type PrecedenceMode = 'standard' | 'sequential'

export type DifficultyLevel = 'easy' | 'medium' | 'hard' | 'expert'

export type CellKind = 'empty' | 'number' | 'operator' | 'equals'

export interface GridCell {
  row: number
  col: number
  key: string
  kind: CellKind
  solutionNumber?: number
  solutionOperator?: OperatorSymbol
  hidden: boolean
}

export interface EquationDef {
  id: string
  orientation: 'horizontal' | 'vertical'
  operandCoords: Array<[number, number]>
  operatorCoords: Array<[number, number]>
  equalsCoord: [number, number]
  resultCoord: [number, number]
}

export interface CrossmathPuzzle {
  id: string
  seed: string
  difficulty: DifficultyLevel
  precedence: PrecedenceMode
  rows: number
  cols: number
  cells: GridCell[][]
  equations: EquationDef[]
  numberBank: number[]
  hiddenNumberCount: number
  hiddenOperatorCount: number
}

export type HintReason
  = | 'wrong_entry'
    | 'single_operator'
    | 'single_result'
    | 'single_operand'
    | 'two_operators'
    | 'cross_deduction'

export interface HintSuggestion {
  equationId: string
  targetRow: number
  targetCol: number
  targetKind: 'number' | 'operator'
  solutionValue: string
  reason: HintReason
  orientation?: 'horizontal' | 'vertical'
  enteredValue?: string
  expectedResult?: number
  explanation: string
}

export interface DifficultyMeta {
  key: DifficultyLevel
  label: string
  shortLabel: string
  subtitle: string
  gridLabel: string
  color: 'success' | 'info' | 'warning' | 'error'
}

export const ALL_OPERATORS: readonly OperatorSymbol[] = ['+', '-', '×', '÷'] as const

export const DIFFICULTY_META: Record<DifficultyLevel, DifficultyMeta> = {
  easy: {
    key: 'easy',
    label: 'Doux (Facile)',
    shortLabel: 'Doux',
    subtitle: 'Grille 5×5 aérée, calculs simples pas-à-pas',
    gridLabel: '5×5',
    color: 'success',
  },
  medium: {
    key: 'medium',
    label: 'Classique (Moyen)',
    shortLabel: 'Classique',
    subtitle: 'Grille 7×7 à 3 termes, nombres et opérateurs mêlés',
    gridLabel: '7×7',
    color: 'info',
  },
  hard: {
    key: 'hard',
    label: 'Avancé (Difficile)',
    shortLabel: 'Avancé',
    subtitle: 'Mosaïque 9×9 en escalier, déductions croisées',
    gridLabel: '9×9',
    color: 'warning',
  },
  expert: {
    key: 'expert',
    label: 'Grand Maître (Expert)',
    shortLabel: 'Grand Maître',
    subtitle: 'Grande grille 11×11 à 18 équations entrelacées',
    gridLabel: '11×11',
    color: 'error',
  },
}
