import type {
  CrossmathPuzzle,
  EquationDef,
  GridCell,
  HintReason,
  HintSuggestion,
  OperatorSymbol,
  PrecedenceMode,
} from './types'
import i18n from '@/plugins/i18n'
import { applyOperator, evaluateEquation } from './math'
import { ALL_OPERATORS } from './types'

export type SingleNumberSolveResult
  = | { kind: 'impossible' }
    | { kind: 'unique', value: number }
    | { kind: 'ambiguous' }

type InverseStep
  = | { kind: 'impossible' }
    | { kind: 'unique', value: number }
    | { kind: 'ambiguous' }

/**
 * Finds non-negative integer X such that applyOperator(X, op, b) === target.
 */
function invertLeft (op: OperatorSymbol, b: number, target: number): InverseStep {
  if (target < 0 || b < 0) {
    return { kind: 'impossible' }
  }
  switch (op) {
    case '+': {
      const x = target - b
      return x >= 0 ? { kind: 'unique', value: x } : { kind: 'impossible' }
    }
    case '-': {
      return { kind: 'unique', value: target + b }
    }
    case '×': {
      if (b === 0) {
        return target === 0 ? { kind: 'ambiguous' } : { kind: 'impossible' }
      }
      return target % b === 0
        ? { kind: 'unique', value: target / b }
        : { kind: 'impossible' }
    }
    case '÷': {
      if (b <= 0) {
        return { kind: 'impossible' }
      }
      return { kind: 'unique', value: target * b }
    }
  }
}

/**
 * Finds non-negative integer X such that applyOperator(a, op, X) === target.
 */
function invertRight (a: number, op: OperatorSymbol, target: number): InverseStep {
  if (target < 0 || a < 0) {
    return { kind: 'impossible' }
  }
  switch (op) {
    case '+': {
      const x = target - a
      return x >= 0 ? { kind: 'unique', value: x } : { kind: 'impossible' }
    }
    case '-': {
      const x = a - target
      return x >= 0 ? { kind: 'unique', value: x } : { kind: 'impossible' }
    }
    case '×': {
      if (a === 0) {
        return target === 0 ? { kind: 'ambiguous' } : { kind: 'impossible' }
      }
      return target % a === 0
        ? { kind: 'unique', value: target / a }
        : { kind: 'impossible' }
    }
    case '÷': {
      if (target === 0) {
        return a === 0 ? { kind: 'ambiguous' } : { kind: 'impossible' }
      }
      if (a === 0 || a % target !== 0) {
        return { kind: 'impossible' }
      }
      const x = a / target
      return x > 0 ? { kind: 'unique', value: x } : { kind: 'impossible' }
    }
  }
}

function isHighPriority (op: OperatorSymbol): boolean {
  return op === '×' || op === '÷'
}

function solveBinaryUnknownNumber (
  operands: ReadonlyArray<number | null>,
  operators: readonly OperatorSymbol[],
  result: number,
  precedence: PrecedenceMode,
): SingleNumberSolveResult {
  const [a, b] = [operands[0] ?? null, operands[1] ?? null]
  const op = operators[0]!
  const step = a === null
    ? invertLeft(op, b!, result)
    : invertRight(a, op, result)

  if (step.kind !== 'unique') {
    return step
  }
  if (step.value < 1) {
    return { kind: 'impossible' }
  }
  const check = a === null
    ? evaluateEquation([step.value, b!], operators, precedence)
    : evaluateEquation([a, step.value], operators, precedence)
  return check === result ? { kind: 'unique', value: step.value } : { kind: 'impossible' }
}

function invertTernaryRightFirst (
  a: number | null,
  b: number | null,
  c: number | null,
  op1: OperatorSymbol,
  op2: OperatorSymbol,
  result: number,
): InverseStep {
  if (a === null) {
    const rightVal = applyOperator(b!, op2, c!)
    if (rightVal === null) {
      return { kind: 'impossible' }
    }
    return invertLeft(op1, rightVal, result)
  }
  const subTarget = invertRight(a, op1, result)
  if (subTarget.kind !== 'unique') {
    return subTarget
  }
  return b === null
    ? invertLeft(op2, c!, subTarget.value)
    : invertRight(b, op2, subTarget.value)
}

function invertTernaryLeftFirst (
  a: number | null,
  b: number | null,
  c: number | null,
  op1: OperatorSymbol,
  op2: OperatorSymbol,
  result: number,
): InverseStep {
  if (c === null) {
    const leftVal = applyOperator(a!, op1, b!)
    if (leftVal === null) {
      return { kind: 'impossible' }
    }
    return invertRight(leftVal, op2, result)
  }
  const subTarget = invertLeft(op2, c, result)
  if (subTarget.kind !== 'unique') {
    return subTarget
  }
  return a === null
    ? invertLeft(op1, b!, subTarget.value)
    : invertRight(a, op1, subTarget.value)
}

function solveTernaryUnknownNumber (
  operands: ReadonlyArray<number | null>,
  operators: readonly OperatorSymbol[],
  result: number,
  precedence: PrecedenceMode,
): SingleNumberSolveResult {
  const [a, b, c] = [operands[0] ?? null, operands[1] ?? null, operands[2] ?? null]
  const [op1, op2] = [operators[0]!, operators[1]!]
  const rightFirst = precedence === 'standard' && !isHighPriority(op1) && isHighPriority(op2)

  const step = rightFirst
    ? invertTernaryRightFirst(a, b, c, op1, op2, result)
    : invertTernaryLeftFirst(a, b, c, op1, op2, result)

  if (step.kind !== 'unique') {
    return step
  }
  if (step.value < 1) {
    return { kind: 'impossible' }
  }
  const candidateOperands = [a ?? step.value, b ?? step.value, c ?? step.value]
  const check = evaluateEquation(candidateOperands, operators, precedence)
  return check === result ? { kind: 'unique', value: step.value } : { kind: 'impossible' }
}

/**
 * Solves for a single missing positive integer (>= 1) in an equation where all operators are known.
 * Exactly one element among operands[] or result must be null.
 */
export function solveSingleUnknownNumber (
  operands: ReadonlyArray<number | null>,
  operators: readonly OperatorSymbol[],
  result: number | null,
  precedence: PrecedenceMode,
): SingleNumberSolveResult {
  if (result === null) {
    const val = evaluateEquation(operands as readonly number[], operators, precedence)
    return val === null || val < 1
      ? { kind: 'impossible' }
      : { kind: 'unique', value: val }
  }

  if (operands.length === 2 && operators.length === 1) {
    return solveBinaryUnknownNumber(operands, operators, result, precedence)
  }

  if (operands.length === 3 && operators.length === 2) {
    return solveTernaryUnknownNumber(operands, operators, result, precedence)
  }

  return { kind: 'impossible' }
}

interface VarDomain {
  row: number
  col: number
  kind: 'number' | 'operator'
  nums: number[]
  ops: OperatorSymbol[]
}

interface SolverState {
  vars: VarDomain[]
  coordToVarIdx: Map<string, number>
}

function cloneState (state: SolverState): SolverState {
  return {
    coordToVarIdx: state.coordToVarIdx,
    vars: state.vars.map(v => ({
      row: v.row,
      col: v.col,
      kind: v.kind,
      nums: [...v.nums],
      ops: [...v.ops],
    })),
  }
}

function buildInitialState (
  cells: GridCell[][],
  maxDomain: number,
): SolverState {
  const vars: VarDomain[] = []
  const coordToVarIdx = new Map<string, number>()
  const fullNums = Array.from({ length: maxDomain }, (_, idx) => idx + 1)

  for (const row of cells) {
    for (const cell of row) {
      if (!cell.hidden) {
        continue
      }
      if (cell.kind === 'number') {
        coordToVarIdx.set(cell.key, vars.length)
        vars.push({
          row: cell.row,
          col: cell.col,
          kind: 'number',
          nums: [...fullNums],
          ops: [],
        })
      } else if (cell.kind === 'operator') {
        coordToVarIdx.set(cell.key, vars.length)
        vars.push({
          row: cell.row,
          col: cell.col,
          kind: 'operator',
          nums: [],
          ops: [...ALL_OPERATORS],
        })
      }
    }
  }

  return { vars, coordToVarIdx }
}

function getKnownNumber (
  cells: GridCell[][],
  state: SolverState,
  coord: [number, number],
): number | null {
  const cell = cells[coord[0]]![coord[1]]!
  if (!cell.hidden) {
    return cell.solutionNumber!
  }
  const idx = state.coordToVarIdx.get(cell.key)!
  const v = state.vars[idx]!
  return v.nums.length === 1 ? v.nums[0]! : null
}

function getKnownOperator (
  cells: GridCell[][],
  state: SolverState,
  coord: [number, number],
): OperatorSymbol | null {
  const cell = cells[coord[0]]![coord[1]]!
  if (!cell.hidden) {
    return cell.solutionOperator!
  }
  const idx = state.coordToVarIdx.get(cell.key)!
  const v = state.vars[idx]!
  return v.ops.length === 1 ? v.ops[0]! : null
}

export type PropagationLevel = 'direct' | 'basic' | 'full'

/**
 * Propagates equation constraints until fixed-point or contradiction.
 * - 'direct': only 1-unknown equations
 * - 'basic': 1-unknown equations + 2-operator equations
 * - 'full': all 1-unknown and 2-unknown equations (including op+num and num+num intersections)
 */
interface UnknownNumRef {
  coord: [number, number]
  role: 'operand' | 'result'
  index: number
  varIdx: number
}

interface UnknownOpRef {
  coord: [number, number]
  index: number
  varIdx: number
}

type StepOutcome = 'contradiction' | 'changed' | 'unchanged'

function propagateOneUnknown (
  state: SolverState,
  operandVals: Array<number | null>,
  operatorVals: Array<OperatorSymbol | null>,
  resultVal: number | null,
  unknownNumCoords: UnknownNumRef[],
  unknownOpCoords: UnknownOpRef[],
  precedence: PrecedenceMode,
): StepOutcome {
  if (unknownOpCoords.length === 1) {
    const target = unknownOpCoords[0]!
    const v = state.vars[target.varIdx]!
    const validOps = v.ops.filter(candOp => {
      const opsCopy = [...operatorVals] as OperatorSymbol[]
      opsCopy[target.index] = candOp
      return evaluateEquation(operandVals as number[], opsCopy, precedence) === resultVal
    })
    if (validOps.length === 0) {
      return 'contradiction'
    }
    if (validOps.length < v.ops.length) {
      v.ops = validOps
      return 'changed'
    }
    return 'unchanged'
  }

  const target = unknownNumCoords[0]!
  const v = state.vars[target.varIdx]!
  const solved = solveSingleUnknownNumber(
    operandVals,
    operatorVals as OperatorSymbol[],
    resultVal,
    precedence,
  )
  if (solved.kind === 'impossible') {
    return 'contradiction'
  }
  if (solved.kind === 'unique') {
    if (!v.nums.includes(solved.value)) {
      return 'contradiction'
    }
    if (v.nums.length > 1) {
      v.nums = [solved.value]
      return 'changed'
    }
  }
  return 'unchanged'
}

function propagateTwoOperators (
  state: SolverState,
  operandVals: number[],
  resultVal: number,
  u0: UnknownOpRef,
  u1: UnknownOpRef,
  precedence: PrecedenceMode,
): StepOutcome {
  const [v0, v1] = [state.vars[u0.varIdx]!, state.vars[u1.varIdx]!]
  const allowed0 = new Set<OperatorSymbol>()
  const allowed1 = new Set<OperatorSymbol>()

  for (const op0 of v0.ops) {
    for (const op1 of v1.ops) {
      if (evaluateEquation(operandVals, [op0, op1], precedence) === resultVal) {
        allowed0.add(op0)
        allowed1.add(op1)
      }
    }
  }

  if (allowed0.size === 0 || allowed1.size === 0) {
    return 'contradiction'
  }
  let changed = false
  if (allowed0.size < v0.ops.length) {
    v0.ops = v0.ops.filter(op => allowed0.has(op))
    changed = true
  }
  if (allowed1.size < v1.ops.length) {
    v1.ops = v1.ops.filter(op => allowed1.has(op))
    changed = true
  }
  return changed ? 'changed' : 'unchanged'
}

function propagateOneOpOneNum (
  state: SolverState,
  operandVals: Array<number | null>,
  operatorVals: Array<OperatorSymbol | null>,
  resultVal: number | null,
  opTarget: UnknownOpRef,
  numTarget: UnknownNumRef,
  precedence: PrecedenceMode,
): StepOutcome {
  const opVar = state.vars[opTarget.varIdx]!
  const numVar = state.vars[numTarget.varIdx]!
  const numSet = new Set(numVar.nums)

  const allowedOps: OperatorSymbol[] = []
  const allowedNums = new Set<number>()
  let unbounded = false

  for (const candOp of opVar.ops) {
    const opsCopy = [...operatorVals] as OperatorSymbol[]
    opsCopy[opTarget.index] = candOp
    const solved = solveSingleUnknownNumber(operandVals, opsCopy, resultVal, precedence)
    if (solved.kind === 'unique' && numSet.has(solved.value)) {
      allowedOps.push(candOp)
      allowedNums.add(solved.value)
    } else if (solved.kind === 'ambiguous') {
      allowedOps.push(candOp)
      unbounded = true
    }
  }

  if (allowedOps.length === 0) {
    return 'contradiction'
  }
  let changed = false
  if (allowedOps.length < opVar.ops.length) {
    opVar.ops = allowedOps
    changed = true
  }
  if (!unbounded) {
    const filteredNums = numVar.nums.filter(n => allowedNums.has(n))
    if (filteredNums.length === 0) {
      return 'contradiction'
    }
    if (filteredNums.length < numVar.nums.length) {
      numVar.nums = filteredNums
      changed = true
    }
  }
  return changed ? 'changed' : 'unchanged'
}

function propagateTwoNumbers (
  state: SolverState,
  operandVals: Array<number | null>,
  operatorVals: OperatorSymbol[],
  resultVal: number | null,
  u0: UnknownNumRef,
  u1: UnknownNumRef,
  precedence: PrecedenceMode,
): StepOutcome {
  const [first, second] = state.vars[u0.varIdx]!.nums.length <= state.vars[u1.varIdx]!.nums.length
    ? [u0, u1]
    : [u1, u0]

  const firstVar = state.vars[first.varIdx]!
  const secondVar = state.vars[second.varIdx]!
  const secondSet = new Set(secondVar.nums)

  const allowedFirst: number[] = []
  const allowedSecond = new Set<number>()
  let unboundedSecond = false

  for (const candVal of firstVar.nums) {
    const opsOperands = [...operandVals]
    let resCopy = resultVal
    if (first.role === 'operand') {
      opsOperands[first.index] = candVal
    } else {
      resCopy = candVal
    }

    const solved = solveSingleUnknownNumber(opsOperands, operatorVals, resCopy, precedence)
    if (solved.kind === 'unique' && secondSet.has(solved.value)) {
      allowedFirst.push(candVal)
      allowedSecond.add(solved.value)
    } else if (solved.kind === 'ambiguous') {
      allowedFirst.push(candVal)
      unboundedSecond = true
    }
  }

  if (allowedFirst.length === 0) {
    return 'contradiction'
  }
  let changed = false
  if (allowedFirst.length < firstVar.nums.length) {
    firstVar.nums = allowedFirst
    changed = true
  }
  if (!unboundedSecond) {
    const filteredSecond = secondVar.nums.filter(n => allowedSecond.has(n))
    if (filteredSecond.length === 0) {
      return 'contradiction'
    }
    if (filteredSecond.length < secondVar.nums.length) {
      secondVar.nums = filteredSecond
      changed = true
    }
  }
  return changed ? 'changed' : 'unchanged'
}

function propagateSingleEquation (
  cells: GridCell[][],
  eq: EquationDef,
  precedence: PrecedenceMode,
  state: SolverState,
  level: PropagationLevel,
): StepOutcome {
  const operandVals = eq.operandCoords.map(c => getKnownNumber(cells, state, c))
  const operatorVals = eq.operatorCoords.map(c => getKnownOperator(cells, state, c))
  const resultVal = getKnownNumber(cells, state, eq.resultCoord)

  const unknownNumCoords: UnknownNumRef[] = []
  const unknownOpCoords: UnknownOpRef[] = []

  for (const [i, operandVal] of operandVals.entries()) {
    if (operandVal === null) {
      const c = eq.operandCoords[i]!
      unknownNumCoords.push({
        coord: c,
        role: 'operand',
        index: i,
        varIdx: state.coordToVarIdx.get(`${c[0]},${c[1]}`)!,
      })
    }
  }
  if (resultVal === null) {
    unknownNumCoords.push({
      coord: eq.resultCoord,
      role: 'result',
      index: -1,
      varIdx: state.coordToVarIdx.get(`${eq.resultCoord[0]},${eq.resultCoord[1]}`)!,
    })
  }
  for (const [i, operatorVal] of operatorVals.entries()) {
    if (operatorVal === null) {
      const c = eq.operatorCoords[i]!
      unknownOpCoords.push({
        coord: c,
        index: i,
        varIdx: state.coordToVarIdx.get(`${c[0]},${c[1]}`)!,
      })
    }
  }

  const totalUnknowns = unknownNumCoords.length + unknownOpCoords.length

  if (totalUnknowns === 0) {
    const evalRes = evaluateEquation(
      operandVals as number[],
      operatorVals as OperatorSymbol[],
      precedence,
    )
    return evalRes === resultVal ? 'unchanged' : 'contradiction'
  }

  if (totalUnknowns === 1) {
    return propagateOneUnknown(
      state,
      operandVals,
      operatorVals,
      resultVal,
      unknownNumCoords,
      unknownOpCoords,
      precedence,
    )
  }

  if (level === 'direct' || totalUnknowns > 2) {
    return 'unchanged'
  }

  if (unknownOpCoords.length === 2) {
    return propagateTwoOperators(
      state,
      operandVals as number[],
      resultVal!,
      unknownOpCoords[0]!,
      unknownOpCoords[1]!,
      precedence,
    )
  }

  if (level === 'basic') {
    return 'unchanged'
  }

  if (unknownOpCoords.length === 1 && unknownNumCoords.length === 1) {
    return propagateOneOpOneNum(
      state,
      operandVals,
      operatorVals,
      resultVal,
      unknownOpCoords[0]!,
      unknownNumCoords[0]!,
      precedence,
    )
  }

  return propagateTwoNumbers(
    state,
    operandVals,
    operatorVals as OperatorSymbol[],
    resultVal,
    unknownNumCoords[0]!,
    unknownNumCoords[1]!,
    precedence,
  )
}

function propagate (
  cells: GridCell[][],
  equations: readonly EquationDef[],
  precedence: PrecedenceMode,
  state: SolverState,
  level: PropagationLevel,
): boolean {
  let changed = true

  while (changed) {
    changed = false
    for (const eq of equations) {
      const outcome = propagateSingleEquation(cells, eq, precedence, state, level)
      if (outcome === 'contradiction') {
        return false
      }
      if (outcome === 'changed') {
        changed = true
      }
    }
  }

  return true
}

function isCompletelySolved (state: SolverState): boolean {
  return state.vars.every(v =>
    v.kind === 'number' ? v.nums.length === 1 : v.ops.length === 1,
  )
}

/**
 * Quick O(1) per-equation check: since operator cells are never shared between equations,
 * any equation whose hidden operators admit >= 2 valid combinations on the true numbers
 * can never have a unique solution.
 */
export function hasLocalOperatorAmbiguity (
  cells: GridCell[][],
  equations: readonly EquationDef[],
  precedence: PrecedenceMode,
): boolean {
  for (const eq of equations) {
    const hiddenOpIndices: number[] = []
    for (let i = 0; i < eq.operatorCoords.length; i++) {
      const c = eq.operatorCoords[i]!
      if (cells[c[0]]![c[1]]!.hidden) {
        hiddenOpIndices.push(i)
      }
    }
    if (hiddenOpIndices.length === 0) {
      continue
    }

    const operands = eq.operandCoords.map(c => cells[c[0]]![c[1]]!.solutionNumber!)
    const result = cells[eq.resultCoord[0]]![eq.resultCoord[1]]!.solutionNumber!
    const baseOps = eq.operatorCoords.map(c => cells[c[0]]![c[1]]!.solutionOperator!)

    if (hiddenOpIndices.length === 1) {
      const idx = hiddenOpIndices[0]!
      let matches = 0
      for (const op of ALL_OPERATORS) {
        const testOps = [...baseOps]
        testOps[idx] = op
        if (evaluateEquation(operands, testOps, precedence) === result) {
          matches++
          if (matches > 1) {
            return true
          }
        }
      }
    } else if (hiddenOpIndices.length === 2) {
      let matches = 0
      for (const op0 of ALL_OPERATORS) {
        for (const op1 of ALL_OPERATORS) {
          if (evaluateEquation(operands, [op0, op1], precedence) === result) {
            matches++
            if (matches > 1) {
              return true
            }
          }
        }
      }
    }
  }
  return false
}

export interface SolveAnalysis {
  solutionCount: number
  solvedByDirect: boolean
  solvedByBasic: boolean
  solvedByFullPropagation: boolean
  maxBranchDepth: number
}

/**
 * Counts solutions up to `limit` (default 2) over integers [1..maxDomain] and operators {'+','-','×','÷'},
 * while classifying deductive solvability level.
 */
export function analyzePuzzleSolvability (
  cells: GridCell[][],
  equations: readonly EquationDef[],
  precedence: PrecedenceMode,
  maxDomain = 120,
  limit = 2,
  maxAllowedDepth = 4,
): SolveAnalysis {
  if (hasLocalOperatorAmbiguity(cells, equations, precedence)) {
    return {
      solutionCount: 2,
      solvedByDirect: false,
      solvedByBasic: false,
      solvedByFullPropagation: false,
      maxBranchDepth: 0,
    }
  }

  // Test direct step solvability
  const directState = buildInitialState(cells, maxDomain)
  if (!propagate(cells, equations, precedence, directState, 'direct')) {
    return {
      solutionCount: 0,
      solvedByDirect: false,
      solvedByBasic: false,
      solvedByFullPropagation: false,
      maxBranchDepth: 0,
    }
  }
  const solvedByDirect = isCompletelySolved(directState)

  // Test basic solvability
  const basicState = cloneState(directState)
  const solvedByBasic = solvedByDirect
    || (propagate(cells, equations, precedence, basicState, 'basic') && isCompletelySolved(basicState))

  // Full propagation
  const rootState = cloneState(basicState)
  if (!propagate(cells, equations, precedence, rootState, 'full')) {
    return {
      solutionCount: 0,
      solvedByDirect: false,
      solvedByBasic: false,
      solvedByFullPropagation: false,
      maxBranchDepth: 0,
    }
  }

  if (isCompletelySolved(rootState)) {
    return {
      solutionCount: 1,
      solvedByDirect,
      solvedByBasic,
      solvedByFullPropagation: true,
      maxBranchDepth: 0,
    }
  }

  let solutions = 0
  let maxDepthObserved = 0

  function dfs (current: SolverState, depth: number): void {
    if (solutions >= limit) {
      return
    }
    if (depth > maxAllowedDepth) {
      // Treat excessive depth as ambiguous so generator skips deep brute-force puzzles
      solutions = limit
      return
    }
    if (depth > maxDepthObserved) {
      maxDepthObserved = depth
    }

    // MRV: choose unassigned variable with smallest domain > 1
    let bestIdx = -1
    let bestSize = Number.POSITIVE_INFINITY

    for (let i = 0; i < current.vars.length; i++) {
      const v = current.vars[i]!
      const size = v.kind === 'number' ? v.nums.length : v.ops.length
      if (size > 1 && size < bestSize) {
        bestSize = size
        bestIdx = i
      }
    }

    if (bestIdx === -1) {
      solutions++
      return
    }

    const chosen = current.vars[bestIdx]!
    if (chosen.kind === 'operator') {
      for (const candOp of chosen.ops) {
        if (solutions >= limit) {
          break
        }
        const nextState = cloneState(current)
        nextState.vars[bestIdx]!.ops = [candOp]
        if (propagate(cells, equations, precedence, nextState, 'full')) {
          if (isCompletelySolved(nextState)) {
            solutions++
          } else {
            dfs(nextState, depth + 1)
          }
        }
      }
    } else {
      for (const candNum of chosen.nums) {
        if (solutions >= limit) {
          break
        }
        const nextState = cloneState(current)
        nextState.vars[bestIdx]!.nums = [candNum]
        if (propagate(cells, equations, precedence, nextState, 'full')) {
          if (isCompletelySolved(nextState)) {
            solutions++
          } else {
            dfs(nextState, depth + 1)
          }
        }
      }
    }
  }

  dfs(rootState, 1)

  return {
    solutionCount: solutions,
    solvedByDirect,
    solvedByBasic,
    solvedByFullPropagation: false,
    maxBranchDepth: maxDepthObserved,
  }
}

export function formatHintExplanation (
  hint: Omit<HintSuggestion, 'explanation'>,
  translate: (key: string, params?: Record<string, unknown>) => string = (key, params) => i18n.global.t(key, params ?? {}),
): string {
  if (hint.reason === 'wrong_entry') {
    return translate('hints.wrongEntry', { value: hint.enteredValue ?? '' })
  }

  const direction = hint.orientation === 'vertical'
    ? translate('hints.dirVertical')
    : translate('hints.dirHorizontal')

  switch (hint.reason) {
    case 'single_operator': {
      return translate('hints.singleOperator', { direction, result: hint.expectedResult ?? '' })
    }
    case 'single_result': {
      return translate('hints.singleResult', { direction })
    }
    case 'single_operand': {
      return translate('hints.singleOperand', { direction, result: hint.expectedResult ?? '' })
    }
    case 'two_operators': {
      return translate('hints.twoOperators', { direction, result: hint.expectedResult ?? '' })
    }
    case 'cross_deduction': {
      return translate('hints.crossDeduction', { direction, result: hint.expectedResult ?? '' })
    }
  }
}

function buildHint (base: Omit<HintSuggestion, 'explanation'>): HintSuggestion {
  return {
    ...base,
    explanation: formatHintExplanation(base),
  }
}

/**
 * Computes a pedagogical, senior-friendly hint based on the puzzle and current player inputs.
 */
export function computeSmartHint (
  puzzle: CrossmathPuzzle,
  userValues: Record<string, string>,
): HintSuggestion | null {
  // 1. Check if any currently filled cell is wrong first, so we never give a misleading deduction
  for (const row of puzzle.cells) {
    for (const cell of row) {
      if (!cell.hidden) {
        continue
      }
      const raw = (userValues[cell.key] ?? '').trim()
      if (!raw) {
        continue
      }
      const expected = cell.kind === 'number'
        ? String(cell.solutionNumber)
        : String(cell.solutionOperator)
      if (raw !== expected) {
        const eq = puzzle.equations.find(e =>
          e.operandCoords.some(c => c[0] === cell.row && c[1] === cell.col)
          || e.operatorCoords.some(c => c[0] === cell.row && c[1] === cell.col)
          || (e.resultCoord[0] === cell.row && e.resultCoord[1] === cell.col),
        )
        return buildHint({
          equationId: eq?.id ?? '',
          targetRow: cell.row,
          targetCol: cell.col,
          targetKind: cell.kind === 'number' ? 'number' : 'operator',
          solutionValue: expected,
          reason: 'wrong_entry',
          enteredValue: raw,
        })
      }
    }
  }

  const isCellKnown = (r: number, c: number): boolean => {
    const cell = puzzle.cells[r]![c]!
    if (!cell.hidden) {
      return true
    }
    const raw = (userValues[cell.key] ?? '').trim()
    return raw !== ''
  }

  // 2. Look for an equation with exactly 1 missing cell (easiest human step!)
  for (const eq of puzzle.equations) {
    const allCoords: Array<{ coord: [number, number], role: 'operand' | 'operator' | 'result' }> = [
      ...eq.operandCoords.map(coord => ({ coord, role: 'operand' as const })),
      ...eq.operatorCoords.map(coord => ({ coord, role: 'operator' as const })),
      { coord: eq.resultCoord, role: 'result' as const },
    ]
    const missing = allCoords.filter(item => !isCellKnown(item.coord[0], item.coord[1]))

    if (missing.length === 1) {
      const m = missing[0]!
      const cell = puzzle.cells[m.coord[0]]![m.coord[1]]!
      const resVal = puzzle.cells[eq.resultCoord[0]]![eq.resultCoord[1]]!.solutionNumber!

      if (m.role === 'operator') {
        return buildHint({
          equationId: eq.id,
          targetRow: cell.row,
          targetCol: cell.col,
          targetKind: 'operator',
          solutionValue: cell.solutionOperator!,
          reason: 'single_operator',
          orientation: eq.orientation,
          expectedResult: resVal,
        })
      }
      const reason: HintReason = m.role === 'result' ? 'single_result' : 'single_operand'
      return buildHint({
        equationId: eq.id,
        targetRow: cell.row,
        targetCol: cell.col,
        targetKind: 'number',
        solutionValue: String(cell.solutionNumber!),
        reason,
        orientation: eq.orientation,
        expectedResult: resVal,
      })
    }
  }

  // 3. Look for an equation with 2 missing cells (e.g. 2 operators or 1 op + 1 number)
  let bestEq: EquationDef | null = null
  let bestMissing: Array<{ coord: [number, number], role: 'operand' | 'operator' | 'result' }> = []

  for (const eq of puzzle.equations) {
    const allCoords: Array<{ coord: [number, number], role: 'operand' | 'operator' | 'result' }> = [
      ...eq.operandCoords.map(coord => ({ coord, role: 'operand' as const })),
      ...eq.operatorCoords.map(coord => ({ coord, role: 'operator' as const })),
      { coord: eq.resultCoord, role: 'result' as const },
    ]
    const missing = allCoords.filter(item => !isCellKnown(item.coord[0], item.coord[1]))
    if (missing.length > 0 && (bestEq === null || missing.length < bestMissing.length)) {
      bestEq = eq
      bestMissing = missing
    }
  }

  if (bestEq && bestMissing.length > 0) {
    const chosen = bestMissing.find(m => m.role === 'operator') ?? bestMissing[0]!
    const cell = puzzle.cells[chosen.coord[0]]![chosen.coord[1]]!
    const resVal = puzzle.cells[bestEq.resultCoord[0]]![bestEq.resultCoord[1]]!.solutionNumber!
    const reason: HintReason = bestMissing.every(m => m.role === 'operator')
      ? 'two_operators'
      : 'cross_deduction'

    return buildHint({
      equationId: bestEq.id,
      targetRow: cell.row,
      targetCol: cell.col,
      targetKind: cell.kind === 'number' ? 'number' : 'operator',
      solutionValue: cell.kind === 'number' ? String(cell.solutionNumber!) : cell.solutionOperator!,
      reason,
      orientation: bestEq.orientation,
      expectedResult: resVal,
    })
  }

  return null
}
