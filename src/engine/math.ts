import type { OperatorSymbol, PrecedenceMode } from './types'

export interface SeededRng {
  next: () => number
  int: (min: number, max: number) => number
  pick: <T>(items: readonly T[]) => T
  shuffle: <T>(items: readonly T[]) => T[]
}

export function hashSeed (seed: string): number {
  let h = 2_166_136_261 >>> 0
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.codePointAt(i) ?? 0
    h = Math.imul(h, 16_777_619)
  }
  return (h >>> 0) || 1
}

export function createRng (seed: string): SeededRng {
  let state = hashSeed(seed)

  const next = (): number => {
    state = Math.trunc(state + 0x6D_2B_79_F5)
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296
  }

  const int = (min: number, max: number): number => {
    return Math.floor(next() * (max - min + 1)) + min
  }

  const pick = <T>(items: readonly T[]): T => {
    if (items.length === 0) {
      throw new Error('Cannot pick from an empty array')
    }
    return items[Math.floor(next() * items.length)]!
  }

  const shuffle = <T>(items: readonly T[]): T[] => {
    const copy = [...items]
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1))
      const tmp = copy[i]!
      copy[i] = copy[j]!
      copy[j] = tmp
    }
    return copy
  }

  return { next, int, pick, shuffle }
}

/**
 * Applies a binary integer operator safely.
 * Returns null if division is not exact, divisor is 0, or subtraction produces a negative value.
 */
export function applyOperator (a: number, op: OperatorSymbol, b: number): number | null {
  switch (op) {
    case '+': {
      return a + b
    }
    case '-': {
      const diff = a - b
      return diff >= 0 ? diff : null
    }
    case '×': {
      return a * b
    }
    case '÷': {
      if (b <= 0 || a % b !== 0) {
        return null
      }
      return a / b
    }
  }
}

function isHighPriority (op: OperatorSymbol): boolean {
  return op === '×' || op === '÷'
}

/**
 * Evaluates a 2-operand or 3-operand equation strictly over non-negative exact integers.
 */
export function evaluateEquation (
  operands: readonly number[],
  operators: readonly OperatorSymbol[],
  precedence: PrecedenceMode,
): number | null {
  if (operands.length === 2 && operators.length === 1) {
    return applyOperator(operands[0]!, operators[0]!, operands[1]!)
  }

  if (operands.length === 3 && operators.length === 2) {
    const [a, b, c] = [operands[0]!, operands[1]!, operands[2]!]
    const [op1, op2] = [operators[0]!, operators[1]!]

    if (precedence === 'standard' && !isHighPriority(op1) && isHighPriority(op2)) {
      const right = applyOperator(b, op2, c)
      if (right === null) {
        return null
      }
      return applyOperator(a, op1, right)
    }

    const left = applyOperator(a, op1, b)
    if (left === null) {
      return null
    }
    return applyOperator(left, op2, c)
  }

  throw new Error(`Unsupported equation shape: ${operands.length} operands, ${operators.length} operators`)
}

export function normalizeOperatorInput (raw: string): OperatorSymbol | null {
  const trimmed = raw.trim()
  switch (trimmed) {
    case '+': {
      return '+'
    }
    case '-':
    case '−':
    case '–': {
      return '-'
    }
    case '*':
    case 'x':
    case 'X':
    case '×': {
      return '×'
    }
    case '/':
    case ':':
    case '÷': {
      return '÷'
    }
    default: {
      return null
    }
  }
}
