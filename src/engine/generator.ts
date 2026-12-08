import type {
  CrossmathPuzzle,
  DifficultyLevel,
  EquationDef,
  GridCell,
  OperatorSymbol,
  PrecedenceMode,
} from './types'
import { applyOperator, createRng, evaluateEquation, type SeededRng } from './math'
import { analyzePuzzleSolvability } from './solver'
import { ALL_OPERATORS } from './types'

interface RawFilledGrid {
  rows: number
  cols: number
  cells: GridCell[][]
  equations: EquationDef[]
}

function createEmptyCells (rows: number, cols: number): GridCell[][] {
  return Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => ({
      row: r,
      col: c,
      key: `${r},${c}`,
      kind: 'empty' as const,
      hidden: false,
    })),
  )
}

function setNumber (cells: GridCell[][], r: number, c: number, val: number): void {
  cells[r]![c] = {
    row: r,
    col: c,
    key: `${r},${c}`,
    kind: 'number',
    solutionNumber: val,
    hidden: false,
  }
}

function setOperator (cells: GridCell[][], r: number, c: number, op: OperatorSymbol): void {
  cells[r]![c] = {
    row: r,
    col: c,
    key: `${r},${c}`,
    kind: 'operator',
    solutionOperator: op,
    hidden: false,
  }
}

function setEquals (cells: GridCell[][], r: number, c: number): void {
  cells[r]![c] = {
    row: r,
    col: c,
    key: `${r},${c}`,
    kind: 'equals',
    hidden: false,
  }
}

function makeHorizontal2 (id: string, row: number, startCol: number): EquationDef {
  return {
    id,
    orientation: 'horizontal',
    operandCoords: [[row, startCol], [row, startCol + 2]],
    operatorCoords: [[row, startCol + 1]],
    equalsCoord: [row, startCol + 3],
    resultCoord: [row, startCol + 4],
  }
}

function makeVertical2 (id: string, col: number, startRow: number): EquationDef {
  return {
    id,
    orientation: 'vertical',
    operandCoords: [[startRow, col], [startRow + 2, col]],
    operatorCoords: [[startRow + 1, col]],
    equalsCoord: [startRow + 3, col],
    resultCoord: [startRow + 4, col],
  }
}

function makeHorizontal3 (id: string, row: number, startCol: number): EquationDef {
  return {
    id,
    orientation: 'horizontal',
    operandCoords: [[row, startCol], [row, startCol + 2], [row, startCol + 4]],
    operatorCoords: [[row, startCol + 1], [row, startCol + 3]],
    equalsCoord: [row, startCol + 5],
    resultCoord: [row, startCol + 6],
  }
}

function makeVertical3 (id: string, col: number, startRow: number): EquationDef {
  return {
    id,
    orientation: 'vertical',
    operandCoords: [[startRow, col], [startRow + 2, col], [startRow + 4, col]],
    operatorCoords: [[startRow + 1, col], [startRow + 3, col]],
    equalsCoord: [startRow + 5, col],
    resultCoord: [startRow + 6, col],
  }
}

const FRIENDLY_NUMBERS = [2, 3, 4, 4, 5, 6, 6, 7, 8, 8, 9, 10, 12, 12] as const

function pickOperand (rng: SeededRng, maxVal: number): number {
  if (rng.next() < 0.7) {
    const filtered = FRIENDLY_NUMBERS.filter(n => n <= maxVal)
    return rng.pick(filtered)
  }
  return rng.int(2, maxVal)
}

function pickBinaryOpAndResult (
  rng: SeededRng,
  a: number,
  b: number,
  maxResult: number,
  allowMulDiv = true,
): { op: OperatorSymbol, result: number } | null {
  const candidates: Array<{ op: OperatorSymbol, result: number, weight: number }> = []
  const ops: readonly OperatorSymbol[] = allowMulDiv ? ALL_OPERATORS : ['+', '-', '×']

  for (const op of ops) {
    const res = applyOperator(a, op, b)
    if (res !== null && res >= 1 && res <= maxResult) {
      // Give slight boost to ÷ and × when exact and reasonable so operators feel rich
      const weight = op === '÷' ? 4 : (op === '×' ? 2 : 1)
      candidates.push({ op, result: res, weight })
    }
  }

  if (candidates.length === 0) {
    return null
  }

  const totalWeight = candidates.reduce((acc, c) => acc + c.weight, 0)
  let roll = rng.next() * totalWeight
  for (const cand of candidates) {
    roll -= cand.weight
    if (roll <= 0) {
      return { op: cand.op, result: cand.result }
    }
  }
  const last = candidates.at(-1)!
  return { op: last.op, result: last.result }
}

function hasZeroTimesTrap (
  operands: [number, number, number],
  ops: [OperatorSymbol, OperatorSymbol],
  precedence: PrecedenceMode,
): boolean {
  const [a, b, c] = operands
  const [op1, op2] = ops
  const rightFirst = precedence === 'standard' && (op1 === '+' || op1 === '-') && (op2 === '×' || op2 === '÷')
  if (rightFirst) {
    const r = applyOperator(b, op2, c)
    return r === 0
  }
  const l = applyOperator(a, op1, b)
  return l === 0 && (op2 === '×' || op2 === '÷')
}

function pickTernaryOpsAndResult (
  rng: SeededRng,
  operands: [number, number, number],
  precedence: PrecedenceMode,
  maxResult: number,
): { ops: [OperatorSymbol, OperatorSymbol], result: number } | null {
  const candidates: Array<{ ops: [OperatorSymbol, OperatorSymbol], result: number, weight: number }> = []

  for (const op1 of ALL_OPERATORS) {
    for (const op2 of ALL_OPERATORS) {
      if (hasZeroTimesTrap(operands, [op1, op2], precedence)) {
        continue
      }
      const res = evaluateEquation(operands, [op1, op2], precedence)
      if (res !== null && res >= 1 && res <= maxResult) {
        let weight = 1
        if (op1 === '÷' || op2 === '÷') {
          weight += 3
        }
        if (op1 === '×' || op2 === '×') {
          weight += 2
        }
        if (op1 !== op2) {
          weight += 2
        }
        candidates.push({ ops: [op1, op2], result: res, weight })
      }
    }
  }

  if (candidates.length === 0) {
    return null
  }

  const totalWeight = candidates.reduce((acc, c) => acc + c.weight, 0)
  let roll = rng.next() * totalWeight
  for (const cand of candidates) {
    roll -= cand.weight
    if (roll <= 0) {
      return { ops: cand.ops, result: cand.result }
    }
  }
  const last = candidates.at(-1)!
  return { ops: last.ops, result: last.result }
}

function fillEasy5x5 (rng: SeededRng): RawFilledGrid {
  const equations: EquationDef[] = [
    makeHorizontal2('H0', 0, 0),
    makeHorizontal2('H2', 2, 0),
    makeHorizontal2('H4', 4, 0),
    makeVertical2('V0', 0, 0),
    makeVertical2('V2', 2, 0),
    makeVertical2('V4', 4, 0),
  ]

  for (let attempt = 0; attempt < 500; attempt++) {
    const n00 = pickOperand(rng, 10)
    const n02 = pickOperand(rng, 10)
    const n20 = pickOperand(rng, 10)
    const n22 = pickOperand(rng, 10)

    const h0 = pickBinaryOpAndResult(rng, n00, n02, 36)
    const h2 = pickBinaryOpAndResult(rng, n20, n22, 36)
    const v0 = pickBinaryOpAndResult(rng, n00, n20, 36)
    const v2 = pickBinaryOpAndResult(rng, n02, n22, 36)
    if (!h0 || !h2 || !v0 || !v2) {
      continue
    }

    const shuffledOpsH = rng.shuffle(ALL_OPERATORS)
    const shuffledOpsV = rng.shuffle(ALL_OPERATORS)

    for (const opH4 of shuffledOpsH) {
      const rH = applyOperator(v0.result, opH4, v2.result)
      if (rH === null || rH < 1 || rH > 45) {
        continue
      }
      for (const opV4 of shuffledOpsV) {
        const rV = applyOperator(h0.result, opV4, h2.result)
        if (rV === rH) {
          const cells = createEmptyCells(5, 5)
          setNumber(cells, 0, 0, n00)
          setNumber(cells, 0, 2, n02)
          setNumber(cells, 0, 4, h0.result)
          setNumber(cells, 2, 0, n20)
          setNumber(cells, 2, 2, n22)
          setNumber(cells, 2, 4, h2.result)
          setNumber(cells, 4, 0, v0.result)
          setNumber(cells, 4, 2, v2.result)
          setNumber(cells, 4, 4, rH)

          setOperator(cells, 0, 1, h0.op)
          setOperator(cells, 2, 1, h2.op)
          setOperator(cells, 4, 1, opH4)
          setOperator(cells, 1, 0, v0.op)
          setOperator(cells, 1, 2, v2.op)
          setOperator(cells, 1, 4, opV4)

          for (const eq of equations) {
            setEquals(cells, eq.equalsCoord[0], eq.equalsCoord[1])
          }
          return { rows: 5, cols: 5, cells, equations }
        }
      }
    }
  }

  throw new Error('Failed to construct 5x5 grid')
}

function fillDense7x7Core (
  rng: SeededRng,
  precedence: PrecedenceMode,
  maxOperand: number,
  maxResult: number,
): RawFilledGrid {
  const equations: EquationDef[] = [
    makeHorizontal3('H0', 0, 0),
    makeHorizontal3('H2', 2, 0),
    makeHorizontal3('H4', 4, 0),
    makeHorizontal3('H6', 6, 0),
    makeVertical3('V0', 0, 0),
    makeVertical3('V2', 2, 0),
    makeVertical3('V4', 4, 0),
    makeVertical3('V6', 6, 0),
  ]

  for (let attempt = 0; attempt < 800; attempt++) {
    const core: number[][] = [
      [pickOperand(rng, maxOperand), pickOperand(rng, maxOperand), pickOperand(rng, maxOperand)],
      [pickOperand(rng, maxOperand), pickOperand(rng, maxOperand), pickOperand(rng, maxOperand)],
      [pickOperand(rng, maxOperand), pickOperand(rng, maxOperand), pickOperand(rng, maxOperand)],
    ]

    const h0 = pickTernaryOpsAndResult(rng, [core[0]![0]!, core[0]![1]!, core[0]![2]!], precedence, maxResult)
    const h2 = pickTernaryOpsAndResult(rng, [core[1]![0]!, core[1]![1]!, core[1]![2]!], precedence, maxResult)
    const h4 = pickTernaryOpsAndResult(rng, [core[2]![0]!, core[2]![1]!, core[2]![2]!], precedence, maxResult)
    if (!h0 || !h2 || !h4) {
      continue
    }

    const v0 = pickTernaryOpsAndResult(rng, [core[0]![0]!, core[1]![0]!, core[2]![0]!], precedence, maxResult)
    const v2 = pickTernaryOpsAndResult(rng, [core[0]![1]!, core[1]![1]!, core[2]![1]!], precedence, maxResult)
    const v4 = pickTernaryOpsAndResult(rng, [core[0]![2]!, core[1]![2]!, core[2]![2]!], precedence, maxResult)
    if (!v0 || !v2 || !v4) {
      continue
    }

    const row6Operands: [number, number, number] = [v0.result, v2.result, v4.result]
    const col6Operands: [number, number, number] = [h0.result, h2.result, h4.result]

    const row6Map = new Map<number, [OperatorSymbol, OperatorSymbol]>()
    for (const opA of rng.shuffle(ALL_OPERATORS)) {
      for (const opB of rng.shuffle(ALL_OPERATORS)) {
        if (hasZeroTimesTrap(row6Operands, [opA, opB], precedence)) {
          continue
        }
        const res = evaluateEquation(row6Operands, [opA, opB], precedence)
        if (res !== null && res >= 1 && res <= maxResult && !row6Map.has(res)) {
          row6Map.set(res, [opA, opB])
        }
      }
    }

    if (row6Map.size === 0) {
      continue
    }

    for (const opC of rng.shuffle(ALL_OPERATORS)) {
      for (const opD of rng.shuffle(ALL_OPERATORS)) {
        if (hasZeroTimesTrap(col6Operands, [opC, opD], precedence)) {
          continue
        }
        const res = evaluateEquation(col6Operands, [opC, opD], precedence)
        if (res !== null && row6Map.has(res)) {
          const h6Ops = row6Map.get(res)!
          const cells = createEmptyCells(7, 7)

          for (let i = 0; i < 3; i++) {
            for (let j = 0; j < 3; j++) {
              setNumber(cells, i * 2, j * 2, core[i]![j]!)
            }
          }
          setNumber(cells, 0, 6, h0.result)
          setNumber(cells, 2, 6, h2.result)
          setNumber(cells, 4, 6, h4.result)
          setNumber(cells, 6, 0, v0.result)
          setNumber(cells, 6, 2, v2.result)
          setNumber(cells, 6, 4, v4.result)
          setNumber(cells, 6, 6, res)

          setOperator(cells, 0, 1, h0.ops[0])
          setOperator(cells, 0, 3, h0.ops[1])
          setOperator(cells, 2, 1, h2.ops[0])
          setOperator(cells, 2, 3, h2.ops[1])
          setOperator(cells, 4, 1, h4.ops[0])
          setOperator(cells, 4, 3, h4.ops[1])
          setOperator(cells, 6, 1, h6Ops[0])
          setOperator(cells, 6, 3, h6Ops[1])

          setOperator(cells, 1, 0, v0.ops[0])
          setOperator(cells, 3, 0, v0.ops[1])
          setOperator(cells, 1, 2, v2.ops[0])
          setOperator(cells, 3, 2, v2.ops[1])
          setOperator(cells, 1, 4, v4.ops[0])
          setOperator(cells, 3, 4, v4.ops[1])
          setOperator(cells, 1, 6, opC)
          setOperator(cells, 3, 6, opD)

          for (const eq of equations) {
            setEquals(cells, eq.equalsCoord[0], eq.equalsCoord[1])
          }

          return { rows: 7, cols: 7, cells, equations }
        }
      }
    }
  }

  throw new Error('Failed to construct 7x7 grid')
}

function fillHard9x9 (rng: SeededRng, precedence: PrecedenceMode): RawFilledGrid {
  const equations: EquationDef[] = [
    makeHorizontal2('H0', 0, 0),
    makeHorizontal3('H2', 2, 0),
    makeHorizontal2('H4a', 4, 0),
    makeHorizontal2('H4b', 4, 4),
    makeHorizontal3('H6', 6, 2),
    makeHorizontal2('H8', 8, 4),
    makeVertical2('V0', 0, 0),
    makeVertical3('V2', 2, 0),
    makeVertical2('V4a', 4, 0),
    makeVertical2('V4b', 4, 4),
    makeVertical3('V6', 6, 2),
    makeVertical2('V8', 8, 4),
  ]

  // Stage 1: upper-left block producing (2,6), (4,4), (6,2)
  for (let outer = 0; outer < 200; outer++) {
    const n00 = pickOperand(rng, 12)
    const n02 = pickOperand(rng, 12)
    const n20 = pickOperand(rng, 12)
    const n22 = pickOperand(rng, 12)

    const h0 = pickBinaryOpAndResult(rng, n00, n02, 48)
    const v0 = pickBinaryOpAndResult(rng, n00, n20, 48)
    if (!h0 || !v0) {
      continue
    }

    const n24 = pickOperand(rng, 12)
    const v4a = pickBinaryOpAndResult(rng, h0.result, n24, 60)
    if (!v4a) {
      continue
    }
    const n44 = v4a.result

    // Find (n42, opH4a) such that applyOperator(v0.result, opH4a, n42) === n44
    let foundH4a: { n42: number, op: OperatorSymbol } | null = null
    for (const opCand of rng.shuffle(ALL_OPERATORS)) {
      for (const n42Cand of rng.shuffle([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 16, 18, 20])) {
        if (applyOperator(v0.result, opCand, n42Cand) === n44) {
          foundH4a = { n42: n42Cand, op: opCand }
          break
        }
      }
      if (foundH4a) {
        break
      }
    }
    if (!foundH4a) {
      continue
    }

    const h2 = pickTernaryOpsAndResult(rng, [n20, n22, n24], precedence, 72)
    const v2 = pickTernaryOpsAndResult(rng, [n02, n22, foundH4a.n42], precedence, 72)
    if (!h2 || !v2) {
      continue
    }

    const n26 = h2.result
    const n62 = v2.result

    // Stage 2: lower-right block closing at (8,8)
    for (let inner = 0; inner < 120; inner++) {
      const n46 = pickOperand(rng, 14)
      const n64 = pickOperand(rng, 14)
      const n66 = pickOperand(rng, 14)

      const h4b = pickBinaryOpAndResult(rng, n44, n46, 72)
      const v4b = pickBinaryOpAndResult(rng, n44, n64, 72)
      if (!h4b || !v4b) {
        continue
      }

      const h6 = pickTernaryOpsAndResult(rng, [n62, n64, n66], precedence, 84)
      const v6 = pickTernaryOpsAndResult(rng, [n26, n46, n66], precedence, 84)
      if (!h6 || !v6) {
        continue
      }

      const n48 = h4b.result
      const n84 = v4b.result
      const n68 = h6.result
      const n86 = v6.result

      for (const opH8 of rng.shuffle(ALL_OPERATORS)) {
        const rH8 = applyOperator(n84, opH8, n86)
        if (rH8 === null || rH8 < 1 || rH8 > 84) {
          continue
        }
        for (const opV8 of rng.shuffle(ALL_OPERATORS)) {
          if (applyOperator(n48, opV8, n68) === rH8) {
            const cells = createEmptyCells(9, 9)

            setNumber(cells, 0, 0, n00)
            setNumber(cells, 0, 2, n02)
            setNumber(cells, 0, 4, h0.result)
            setNumber(cells, 2, 0, n20)
            setNumber(cells, 2, 2, n22)
            setNumber(cells, 2, 4, n24)
            setNumber(cells, 2, 6, n26)
            setNumber(cells, 4, 0, v0.result)
            setNumber(cells, 4, 2, foundH4a.n42)
            setNumber(cells, 4, 4, n44)
            setNumber(cells, 4, 6, n46)
            setNumber(cells, 4, 8, n48)
            setNumber(cells, 6, 2, n62)
            setNumber(cells, 6, 4, n64)
            setNumber(cells, 6, 6, n66)
            setNumber(cells, 6, 8, n68)
            setNumber(cells, 8, 4, n84)
            setNumber(cells, 8, 6, n86)
            setNumber(cells, 8, 8, rH8)

            setOperator(cells, 0, 1, h0.op)
            setOperator(cells, 2, 1, h2.ops[0])
            setOperator(cells, 2, 3, h2.ops[1])
            setOperator(cells, 4, 1, foundH4a.op)
            setOperator(cells, 4, 5, h4b.op)
            setOperator(cells, 6, 3, h6.ops[0])
            setOperator(cells, 6, 5, h6.ops[1])
            setOperator(cells, 8, 5, opH8)

            setOperator(cells, 1, 0, v0.op)
            setOperator(cells, 1, 2, v2.ops[0])
            setOperator(cells, 3, 2, v2.ops[1])
            setOperator(cells, 1, 4, v4a.op)
            setOperator(cells, 5, 4, v4b.op)
            setOperator(cells, 3, 6, v6.ops[0])
            setOperator(cells, 5, 6, v6.ops[1])
            setOperator(cells, 5, 8, opV8)

            for (const eq of equations) {
              setEquals(cells, eq.equalsCoord[0], eq.equalsCoord[1])
            }

            return { rows: 9, cols: 9, cells, equations }
          }
        }
      }
    }
  }

  throw new Error('Failed to construct 9x9 grid')
}

function fillRightWing5x5 (
  rng: SeededRng,
  leftColVals: [number, number, number],
  maxResult: number,
): {
  n08: number
  n28: number
  n48: number
  n010: number
  n210: number
  n410: number
  opH0: OperatorSymbol
  opH2: OperatorSymbol
  opH4: OperatorSymbol
  opV8: OperatorSymbol
  opV10: OperatorSymbol
} | null {
  const [n06, n26, n46] = leftColVals
  for (let attempt = 0; attempt < 250; attempt++) {
    const n08 = pickOperand(rng, 14)
    const n28 = pickOperand(rng, 14)

    const h0 = pickBinaryOpAndResult(rng, n06, n08, maxResult)
    const h2 = pickBinaryOpAndResult(rng, n26, n28, maxResult)
    const v8 = pickBinaryOpAndResult(rng, n08, n28, maxResult)
    if (!h0 || !h2 || !v8) {
      continue
    }

    for (const opH4 of rng.shuffle(ALL_OPERATORS)) {
      const rH = applyOperator(n46, opH4, v8.result)
      if (rH === null || rH < 1 || rH > maxResult) {
        continue
      }
      for (const opV10 of rng.shuffle(ALL_OPERATORS)) {
        if (applyOperator(h0.result, opV10, h2.result) === rH) {
          return {
            n08,
            n28,
            n48: v8.result,
            n010: h0.result,
            n210: h2.result,
            n410: rH,
            opH0: h0.op,
            opH2: h2.op,
            opH4,
            opV8: v8.op,
            opV10,
          }
        }
      }
    }
  }
  return null
}

function fillExpert11x11 (rng: SeededRng, precedence: PrecedenceMode): RawFilledGrid {
  for (let outer = 0; outer < 100; outer++) {
    const core = fillDense7x7Core(rng, precedence, 12, 72)

    const rightSeed: [number, number, number] = [
      core.cells[0]![6]!.solutionNumber!,
      core.cells[2]![6]!.solutionNumber!,
      core.cells[4]![6]!.solutionNumber!,
    ]
    const topRight = fillRightWing5x5(rng, rightSeed, 96)
    if (!topRight) {
      continue
    }

    // Transpose symmetry for bottom-left wing sharing (6,0), (6,2), (6,4)
    const bottomSeed: [number, number, number] = [
      core.cells[6]![0]!.solutionNumber!,
      core.cells[6]![2]!.solutionNumber!,
      core.cells[6]![4]!.solutionNumber!,
    ]
    const bottomLeft = fillRightWing5x5(rng, bottomSeed, 96)
    if (!bottomLeft) {
      continue
    }

    const cells = createEmptyCells(11, 11)
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        cells[r]![c] = { ...core.cells[r]![c]! }
      }
    }

    // Populate top-right wing (rows 0..4, cols 6..10)
    setNumber(cells, 0, 8, topRight.n08)
    setNumber(cells, 2, 8, topRight.n28)
    setNumber(cells, 4, 8, topRight.n48)
    setNumber(cells, 0, 10, topRight.n010)
    setNumber(cells, 2, 10, topRight.n210)
    setNumber(cells, 4, 10, topRight.n410)
    setOperator(cells, 0, 7, topRight.opH0)
    setOperator(cells, 2, 7, topRight.opH2)
    setOperator(cells, 4, 7, topRight.opH4)
    setOperator(cells, 1, 8, topRight.opV8)
    setOperator(cells, 1, 10, topRight.opV10)

    // Populate bottom-left wing (rows 6..10, cols 0..4 — transposed from fillRightWing5x5)
    setNumber(cells, 8, 0, bottomLeft.n08)
    setNumber(cells, 8, 2, bottomLeft.n28)
    setNumber(cells, 8, 4, bottomLeft.n48)
    setNumber(cells, 10, 0, bottomLeft.n010)
    setNumber(cells, 10, 2, bottomLeft.n210)
    setNumber(cells, 10, 4, bottomLeft.n410)
    setOperator(cells, 7, 0, bottomLeft.opH0)
    setOperator(cells, 7, 2, bottomLeft.opH2)
    setOperator(cells, 7, 4, bottomLeft.opH4)
    setOperator(cells, 8, 1, bottomLeft.opV8)
    setOperator(cells, 10, 1, bottomLeft.opV10)

    const equations: EquationDef[] = [
      ...core.equations,
      makeHorizontal2('H0_TR', 0, 6),
      makeHorizontal2('H2_TR', 2, 6),
      makeHorizontal2('H4_TR', 4, 6),
      makeVertical2('V8_TR', 8, 0),
      makeVertical2('V10_TR', 10, 0),
      makeVertical2('V0_BL', 0, 6),
      makeVertical2('V2_BL', 2, 6),
      makeVertical2('V4_BL', 4, 6),
      makeHorizontal2('H8_BL', 8, 0),
      makeHorizontal2('H10_BL', 10, 0),
    ]

    for (const eq of equations) {
      setEquals(cells, eq.equalsCoord[0], eq.equalsCoord[1])
    }

    return { rows: 11, cols: 11, cells, equations }
  }

  throw new Error('Failed to construct 11x11 grid')
}

interface BlankingTargets {
  targetNumbers: number
  targetOperators: number
  minOperators: number
  minNumbers: number
}

const BLANKING_CONFIG: Record<DifficultyLevel, BlankingTargets> = {
  easy: {
    targetNumbers: 4,
    targetOperators: 2,
    minOperators: 1,
    minNumbers: 3,
  },
  medium: {
    targetNumbers: 7,
    targetOperators: 5,
    minOperators: 3,
    minNumbers: 5,
  },
  hard: {
    targetNumbers: 11,
    targetOperators: 8,
    minOperators: 5,
    minNumbers: 8,
  },
  expert: {
    targetNumbers: 16,
    targetOperators: 12,
    minOperators: 7,
    minNumbers: 12,
  },
}

function acceptsDifficultySolvability (
  difficulty: DifficultyLevel,
  analysis: ReturnType<typeof analyzePuzzleSolvability>,
): boolean {
  if (analysis.solutionCount !== 1) {
    return false
  }
  switch (difficulty) {
    case 'easy': {
      return analysis.solvedByDirect
    }
    case 'medium': {
      return analysis.solvedByBasic || analysis.solvedByFullPropagation
    }
    case 'hard': {
      return analysis.solvedByFullPropagation
    }
    case 'expert': {
      return analysis.solvedByFullPropagation || analysis.maxBranchDepth <= 2
    }
  }
}

export interface GeneratePuzzleOptions {
  difficulty: DifficultyLevel
  precedence?: PrecedenceMode
  seed?: string
}

export function createDailySeed (
  dateStr?: string,
  difficulty: DifficultyLevel = 'medium',
  precedence: PrecedenceMode = 'standard',
): string {
  const iso = dateStr ?? new Date().toISOString().slice(0, 10)
  return `JOUR-${iso}-${difficulty}-${precedence}`
}

export function createRandomSeed (prefix = 'AR'): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 6; i++) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)]
  }
  return `${prefix}-${code}`
}

export function generatePuzzle (options: GeneratePuzzleOptions): CrossmathPuzzle {
  const difficulty = options.difficulty
  const precedence = options.precedence ?? 'standard'
  const seed = options.seed ?? createRandomSeed()
  const targets = BLANKING_CONFIG[difficulty]

  for (let gridAttempt = 0; gridAttempt < 40; gridAttempt++) {
    const attemptRng = createRng(`${seed}#${gridAttempt}`)

    let raw: RawFilledGrid
    switch (difficulty) {
      case 'easy': {
        raw = fillEasy5x5(attemptRng)
        break
      }
      case 'medium': {
        raw = fillDense7x7Core(attemptRng, precedence, 11, 72)
        break
      }
      case 'hard': {
        raw = fillHard9x9(attemptRng, precedence)
        break
      }
      case 'expert': {
        raw = fillExpert11x11(attemptRng, precedence)
        break
      }
    }

    const numCells: GridCell[] = []
    const opCells: GridCell[] = []
    let maxNumberInGrid = 1

    for (const row of raw.cells) {
      for (const cell of row) {
        if (cell.kind === 'number') {
          numCells.push(cell)
          if ((cell.solutionNumber ?? 1) > maxNumberInGrid) {
            maxNumberInGrid = cell.solutionNumber!
          }
        } else if (cell.kind === 'operator') {
          opCells.push(cell)
        }
      }
    }

    const maxDomain = Math.max(110, maxNumberInGrid + 20)
    const shuffledOps = attemptRng.shuffle(opCells)
    const shuffledNums = attemptRng.shuffle(numCells)

    // Interleave operator and number blanking so operators get fair priority before numbers lock them
    const interleaved: GridCell[] = []
    const maxLen = Math.max(shuffledOps.length, shuffledNums.length)
    for (let i = 0; i < maxLen; i++) {
      if (i < shuffledOps.length) {
        interleaved.push(shuffledOps[i]!)
      }
      if (i < shuffledNums.length) {
        interleaved.push(shuffledNums[i]!)
      }
    }

    let hiddenNums = 0
    let hiddenOps = 0

    for (const candidate of interleaved) {
      if (candidate.kind === 'number' && hiddenNums >= targets.targetNumbers) {
        continue
      }
      if (candidate.kind === 'operator' && hiddenOps >= targets.targetOperators) {
        continue
      }

      candidate.hidden = true
      const analysis = analyzePuzzleSolvability(
        raw.cells,
        raw.equations,
        precedence,
        maxDomain,
        2,
        difficulty === 'expert' ? 2 : 0,
      )

      if (acceptsDifficultySolvability(difficulty, analysis)) {
        if (candidate.kind === 'number') {
          hiddenNums++
        } else {
          hiddenOps++
        }
      } else {
        candidate.hidden = false
      }
    }

    if (hiddenOps >= targets.minOperators && hiddenNums >= targets.minNumbers) {
      const numberBank = numCells
        .filter(c => c.hidden)
        .map(c => c.solutionNumber!)
        .toSorted((a, b) => a - b)

      return {
        id: `${difficulty}-${precedence}-${seed}`,
        seed,
        difficulty,
        precedence,
        rows: raw.rows,
        cols: raw.cols,
        cells: raw.cells,
        equations: raw.equations,
        numberBank,
        hiddenNumberCount: hiddenNums,
        hiddenOperatorCount: hiddenOps,
      }
    }
  }

  throw new Error(`Unable to generate valid unique puzzle for ${difficulty} (${seed})`)
}

/**
 * Evaluates whether a given equation is currently complete and mathematically valid
 * according to the player's current entries.
 */
export function checkEquationStatus (
  puzzle: CrossmathPuzzle,
  eq: EquationDef,
  userValues: Record<string, string>,
): 'incomplete' | 'valid' | 'invalid' {
  const operands: number[] = []
  for (const [r, c] of eq.operandCoords) {
    const cell = puzzle.cells[r]![c]!
    if (cell.hidden) {
      const raw = (userValues[cell.key] ?? '').trim()
      if (!raw || !/^\d+$/.test(raw)) {
        return 'incomplete'
      }
      operands.push(Number(raw))
    } else {
      operands.push(cell.solutionNumber!)
    }
  }

  const operators: OperatorSymbol[] = []
  for (const [r, c] of eq.operatorCoords) {
    const cell = puzzle.cells[r]![c]!
    if (cell.hidden) {
      const raw = (userValues[cell.key] ?? '').trim() as OperatorSymbol
      if (!ALL_OPERATORS.includes(raw)) {
        return 'incomplete'
      }
      operators.push(raw)
    } else {
      operators.push(cell.solutionOperator!)
    }
  }

  const resCell = puzzle.cells[eq.resultCoord[0]]![eq.resultCoord[1]]!
  let resVal: number
  if (resCell.hidden) {
    const raw = (userValues[resCell.key] ?? '').trim()
    if (!raw || !/^\d+$/.test(raw)) {
      return 'incomplete'
    }
    resVal = Number(raw)
  } else {
    resVal = resCell.solutionNumber!
  }

  const evaluated = evaluateEquation(operands, operators, puzzle.precedence)
  return evaluated === resVal ? 'valid' : 'invalid'
}

export function isPuzzleSolved (
  puzzle: CrossmathPuzzle,
  userValues: Record<string, string>,
): boolean {
  for (const eq of puzzle.equations) {
    if (checkEquationStatus(puzzle, eq, userValues) !== 'valid') {
      return false
    }
  }
  return true
}
