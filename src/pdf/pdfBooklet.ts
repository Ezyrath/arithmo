import type {
  CrossmathPuzzle,
  DifficultyLevel,
  PrecedenceMode,
} from '@/engine/types'
import { jsPDF } from 'jspdf'
import { createRandomSeed, generatePuzzle } from '@/engine/generator'
import { type AppMessageSchema, messages, type SupportedLocale } from '@/locales'
import i18n from '@/plugins/i18n'

export type DifficultySelection = DifficultyLevel | 'progressive'

export interface BookletConfig {
  title: string
  puzzlePageCount: number
  puzzlesPerPage: 1 | 2 | 4
  difficultyMode: DifficultySelection
  precedence: PrecedenceMode
  showNumberBank: boolean
  baseSeed?: string
  locale?: SupportedLocale
}

export interface GeneratedBooklet {
  puzzles: CrossmathPuzzle[]
  pdfBytes: Uint8Array
  totalPages: number
  puzzlePages: number
  solutionPages: number
  filename: string
}

const PROGRESSIVE_ORDER: readonly DifficultyLevel[] = ['easy', 'medium', 'hard', 'expert']

function fmt (template: string, params: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(params[key] ?? ''))
}

/**
 * Normalizes characters outside WinAnsi / Latin-1 so built-in jsPDF Helvetica never outputs garbled glyphs.
 */
export function sanitizePdfText (input: string): string {
  return input
    .replace(/[−–—]/g, '-')
    .replace(/…/g, '...')
    .replace(/[’‘]/g, '\'')
    .replace(/[“”]/g, '"')
}

export function resolvePuzzleDifficulty (
  mode: DifficultySelection,
  index: number,
  totalPuzzles: number,
): DifficultyLevel {
  if (mode !== 'progressive') {
    return mode
  }
  if (totalPuzzles <= 1) {
    return 'medium'
  }
  const ratio = index / totalPuzzles
  const tierIdx = Math.min(
    PROGRESSIVE_ORDER.length - 1,
    Math.floor(ratio * PROGRESSIVE_ORDER.length),
  )
  return PROGRESSIVE_ORDER[tierIdx]!
}

export function buildBookletPuzzles (config: BookletConfig): CrossmathPuzzle[] {
  const safePages = Math.max(1, Math.min(30, Math.floor(config.puzzlePageCount)))
  const totalPuzzles = safePages * config.puzzlesPerPage
  const rootSeed = config.baseSeed ?? createRandomSeed('CAHIER')
  const puzzles: CrossmathPuzzle[] = []

  for (let i = 0; i < totalPuzzles; i++) {
    const difficulty = resolvePuzzleDifficulty(config.difficultyMode, i, totalPuzzles)
    puzzles.push(
      generatePuzzle({
        difficulty,
        precedence: config.precedence,
        seed: `${rootSeed}-G${i + 1}`,
      }),
    )
  }

  return puzzles
}

interface BoxRect {
  x: number
  y: number
  w: number
  h: number
}

function drawPageHeader (
  doc: jsPDF,
  title: string,
  precedence: PrecedenceMode,
  pageLabel: string,
  isSolutionPage: boolean,
  dict: AppMessageSchema,
): number {
  const marginX = 14
  const pageW = 210

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(14)
  doc.setTextColor(15, 23, 42)
  const cleanTitle = sanitizePdfText(title.trim() || dict.print.defaultBookletTitle)
  doc.text(
    isSolutionPage ? `${cleanTitle} - ${sanitizePdfText(dict.print.pdf.solutionsSuffix)}` : cleanTitle,
    marginX,
    13,
  )

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9.5)
  doc.setTextColor(71, 85, 105)
  doc.text(sanitizePdfText(pageLabel), pageW - marginX, 13, { align: 'right' })

  doc.setFillColor(241, 245, 249)
  doc.setDrawColor(203, 213, 225)
  doc.setLineWidth(0.25)
  doc.roundedRect(marginX, 16, pageW - marginX * 2, 8.5, 1.5, 1.5, 'FD')

  const ruleText = precedence === 'standard'
    ? dict.print.pdf.ruleStandard
    : dict.print.pdf.ruleSequential

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8.2)
  doc.setTextColor(30, 58, 138)
  doc.text(sanitizePdfText(ruleText), marginX + 3, 21.4)

  if (!isSolutionPage) {
    const legendX = pageW - marginX - 62
    doc.setFillColor(255, 255, 255)
    doc.setDrawColor(30, 41, 59)
    doc.setLineWidth(0.35)
    doc.roundedRect(legendX, 18.2, 4, 4, 0.7, 0.7, 'FD')

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7.8)
    doc.setTextColor(30, 41, 59)
    doc.text(sanitizePdfText(dict.print.pdf.legendNumber), legendX + 5.3, 21.3)

    const opCircleX = legendX + 24
    doc.circle(opCircleX, 20.2, 2.1, 'FD')
    doc.text(sanitizePdfText(dict.print.pdf.legendOperator), opCircleX + 3.4, 21.3)
  }

  return 28
}

function drawPdfGridCell (
  doc: jsPDF,
  cell: CrossmathPuzzle['cells'][number][number],
  cellSize: number,
  innerSize: number,
  boxX: number,
  boxY: number,
  cx: number,
  cy: number,
  isSolution: boolean,
): void {
  if (cell.kind === 'empty') {
    return
  }

  if (cell.kind === 'equals') {
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(Math.max(6.5, cellSize * 1.15))
    doc.setTextColor(51, 65, 85)
    doc.text('=', cx, cy, { align: 'center', baseline: 'middle' })
    return
  }

  if (cell.kind === 'number') {
    if (cell.hidden && !isSolution) {
      doc.setFillColor(255, 255, 255)
      doc.setDrawColor(15, 23, 42)
      doc.setLineWidth(0.45)
      doc.roundedRect(boxX, boxY, innerSize, innerSize, innerSize * 0.14, innerSize * 0.14, 'FD')
      return
    }

    const highlightSolved = cell.hidden && isSolution
    if (highlightSolved) {
      doc.setFillColor(220, 252, 231)
      doc.setDrawColor(22, 163, 74)
      doc.setLineWidth(0.35)
      doc.setTextColor(21, 128, 61)
    } else {
      doc.setFillColor(238, 242, 246)
      doc.setDrawColor(148, 163, 184)
      doc.setLineWidth(0.28)
      doc.setTextColor(15, 23, 42)
    }
    doc.roundedRect(boxX, boxY, innerSize, innerSize, innerSize * 0.14, innerSize * 0.14, 'FD')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(Math.max(6, cellSize * 1.1))
    doc.text(String(cell.solutionNumber ?? ''), cx, cy + cellSize * 0.03, {
      align: 'center',
      baseline: 'middle',
    })
    return
  }

  const radius = innerSize * 0.44
  if (cell.hidden && !isSolution) {
    doc.setFillColor(255, 255, 255)
    doc.setDrawColor(29, 78, 216)
    doc.setLineWidth(0.42)
    doc.circle(cx, cy, radius, 'FD')
    doc.setDrawColor(191, 219, 254)
    doc.setLineWidth(0.2)
    doc.circle(cx, cy, radius * 0.78, 'S')
    return
  }

  const highlightOp = cell.hidden && isSolution
  if (highlightOp) {
    doc.setFillColor(254, 243, 199)
    doc.setDrawColor(217, 119, 6)
    doc.setLineWidth(0.35)
    doc.setTextColor(146, 64, 14)
  } else {
    doc.setFillColor(226, 232, 240)
    doc.setDrawColor(148, 163, 184)
    doc.setLineWidth(0.25)
    doc.setTextColor(30, 41, 59)
  }
  doc.circle(cx, cy, radius, 'FD')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(Math.max(6.5, cellSize * 1.18))
  doc.text(sanitizePdfText(cell.solutionOperator ?? ''), cx, cy + cellSize * 0.02, {
    align: 'center',
    baseline: 'middle',
  })
}

function drawPuzzleInRect (
  doc: jsPDF,
  puzzle: CrossmathPuzzle,
  puzzleNumber: number,
  rect: BoxRect,
  options: {
    isSolution: boolean
    showNumberBank: boolean
    dict: AppMessageSchema
  },
): void {
  const { isSolution, showNumberBank, dict } = options
  const diffDict = dict.difficulty[puzzle.difficulty]

  doc.setDrawColor(203, 213, 225)
  doc.setLineWidth(0.25)
  doc.roundedRect(rect.x, rect.y, rect.w, rect.h, 2, 2, 'S')

  const headerH = isSolution ? 6.5 : 8.5
  doc.setFillColor(isSolution ? 240 : 248, isSolution ? 253 : 250, isSolution ? 244 : 252)
  doc.roundedRect(rect.x + 0.3, rect.y + 0.3, rect.w - 0.6, headerH, 1.8, 1.8, 'F')

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(isSolution ? 8 : 10)
  doc.setTextColor(15, 23, 42)
  const heading = isSolution
    ? fmt(dict.print.pdf.solutionHeader, { num: puzzleNumber, difficulty: diffDict.shortLabel })
    : fmt(dict.print.pdf.puzzleHeader, { num: puzzleNumber, difficulty: diffDict.label })
  doc.text(sanitizePdfText(heading), rect.x + 3, rect.y + (isSolution ? 4.6 : 5.8))

  if (!isSolution) {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(100, 116, 139)
    const statsLabel = fmt(dict.print.pdf.toFindStats, {
      numbers: puzzle.hiddenNumberCount,
      operators: puzzle.hiddenOperatorCount,
    })
    doc.text(sanitizePdfText(statsLabel), rect.x + rect.w - 3, rect.y + 5.8, { align: 'right' })
  }

  const bankHeight = !isSolution && showNumberBank ? 10 : 0
  const pad = isSolution ? 2.5 : 4
  const availW = rect.w - pad * 2
  const availH = rect.h - headerH - bankHeight - pad * 2

  const maxCellSize = isSolution ? 9 : 17.5
  const cellSize = Math.min(maxCellSize, availW / puzzle.cols, availH / puzzle.rows)

  const gridW = cellSize * puzzle.cols
  const gridH = cellSize * puzzle.rows
  const startX = rect.x + (rect.w - gridW) / 2
  const startY = rect.y + headerH + pad + (availH - gridH) / 2

  const gap = cellSize * 0.06
  const innerSize = cellSize - gap * 2

  for (let r = 0; r < puzzle.rows; r++) {
    for (let c = 0; c < puzzle.cols; c++) {
      drawPdfGridCell(
        doc,
        puzzle.cells[r]![c]!,
        cellSize,
        innerSize,
        startX + c * cellSize + gap,
        startY + r * cellSize + gap,
        startX + c * cellSize + cellSize / 2,
        startY + r * cellSize + cellSize / 2,
        isSolution,
      )
    }
  }

  if (!isSolution && showNumberBank && puzzle.numberBank.length > 0) {
    const bankY = rect.y + rect.h - bankHeight + 1.5
    doc.setFillColor(248, 250, 252)
    doc.setDrawColor(226, 232, 240)
    doc.setLineWidth(0.2)
    doc.roundedRect(rect.x + 3, bankY, rect.w - 6, bankHeight - 3, 1.2, 1.2, 'FD')

    const bankStr = `${dict.print.pdf.numberBankPrefix}  ${puzzle.numberBank.join('  ·  ')}`
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(puzzle.numberBank.length > 14 ? 7.2 : 8.3)
    doc.setTextColor(51, 65, 85)
    const lines = doc.splitTextToSize(sanitizePdfText(bankStr), rect.w - 10) as string[]
    doc.text(lines.slice(0, 2), rect.x + 5, bankY + (lines.length > 1 ? 2.7 : 4.1))
  }
}

function computePuzzleSlots (puzzlesPerPage: 1 | 2 | 4, topY: number): BoxRect[] {
  const marginX = 14
  const bottomMargin = 12
  const usableW = 210 - marginX * 2
  const usableH = 297 - topY - bottomMargin

  if (puzzlesPerPage === 1) {
    return [{ x: marginX, y: topY, w: usableW, h: usableH }]
  }

  if (puzzlesPerPage === 2) {
    const gapY = 5
    const h = (usableH - gapY) / 2
    return [
      { x: marginX, y: topY, w: usableW, h },
      { x: marginX, y: topY + h + gapY, w: usableW, h },
    ]
  }

  const gapX = 5
  const gapY = 5
  const w = (usableW - gapX) / 2
  const h = (usableH - gapY) / 2
  return [
    { x: marginX, y: topY, w, h },
    { x: marginX + w + gapX, y: topY, w, h },
    { x: marginX, y: topY + h + gapY, w, h },
    { x: marginX + w + gapX, y: topY + h + gapY, w, h },
  ]
}

function computeSolutionGridSpec (totalPuzzles: number): { cols: number, rows: number, perPage: number } {
  if (totalPuzzles <= 2) {
    return { cols: 1, rows: 2, perPage: 2 }
  }
  if (totalPuzzles <= 4) {
    return { cols: 2, rows: 2, perPage: 4 }
  }
  if (totalPuzzles <= 6) {
    return { cols: 2, rows: 3, perPage: 6 }
  }
  if (totalPuzzles <= 9) {
    return { cols: 3, rows: 3, perPage: 9 }
  }
  return { cols: 3, rows: 4, perPage: 12 }
}

export function generateBookletPdf (
  config: BookletConfig,
  existingPuzzles?: CrossmathPuzzle[],
): GeneratedBooklet {
  const activeLocale: SupportedLocale = config.locale ?? (i18n.global.locale.value as SupportedLocale)
  const dict = messages[activeLocale] ?? messages.fr
  const puzzles = existingPuzzles ?? buildBookletPuzzles(config)
  const puzzlePages = Math.max(1, Math.ceil(puzzles.length / config.puzzlesPerPage))
  const solSpec = computeSolutionGridSpec(puzzles.length)
  const solutionPages = Math.max(1, Math.ceil(puzzles.length / solSpec.perPage))
  const totalPages = puzzlePages + solutionPages

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  })

  for (let p = 0; p < puzzlePages; p++) {
    if (p > 0) {
      doc.addPage('a4', 'portrait')
    }
    const topY = drawPageHeader(
      doc,
      config.title,
      config.precedence,
      fmt(dict.print.pdf.puzzlePageBadge, { current: p + 1, total: puzzlePages }),
      false,
      dict,
    )
    const slots = computePuzzleSlots(config.puzzlesPerPage, topY)
    for (let s = 0; s < config.puzzlesPerPage; s++) {
      const idx = p * config.puzzlesPerPage + s
      if (idx >= puzzles.length) {
        break
      }
      drawPuzzleInRect(doc, puzzles[idx]!, idx + 1, slots[s]!, {
        isSolution: false,
        showNumberBank: config.showNumberBank,
        dict,
      })
    }

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7.5)
    doc.setTextColor(148, 163, 184)
    doc.text(
      sanitizePdfText(fmt(dict.print.pdf.footerPage, { current: p + 1, total: totalPages })),
      105,
      292,
      { align: 'center' },
    )
  }

  const marginX = 14
  const bottomMargin = 12
  const gapX = 4
  const gapY = 4

  for (let sp = 0; sp < solutionPages; sp++) {
    doc.addPage('a4', 'portrait')
    const currentOverallPage = puzzlePages + sp + 1
    const topY = drawPageHeader(
      doc,
      config.title,
      config.precedence,
      solutionPages === 1
        ? dict.print.pdf.singleSolutionPageBadge
        : fmt(dict.print.pdf.multiSolutionPageBadge, { current: sp + 1, total: solutionPages }),
      true,
      dict,
    )

    const usableW = 210 - marginX * 2
    const usableH = 297 - topY - bottomMargin
    const slotW = (usableW - gapX * (solSpec.cols - 1)) / solSpec.cols
    const slotH = (usableH - gapY * (solSpec.rows - 1)) / solSpec.rows

    for (let k = 0; k < solSpec.perPage; k++) {
      const idx = sp * solSpec.perPage + k
      if (idx >= puzzles.length) {
        break
      }
      const r = Math.floor(k / solSpec.cols)
      const c = k % solSpec.cols
      const rect: BoxRect = {
        x: marginX + c * (slotW + gapX),
        y: topY + r * (slotH + gapY),
        w: slotW,
        h: slotH,
      }
      drawPuzzleInRect(doc, puzzles[idx]!, idx + 1, rect, {
        isSolution: true,
        showNumberBank: false,
        dict,
      })
    }

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7.5)
    doc.setTextColor(148, 163, 184)
    doc.text(
      sanitizePdfText(fmt(dict.print.pdf.footerSolutionsPage, { current: currentOverallPage, total: totalPages })),
      105,
      292,
      { align: 'center' },
    )
  }

  const arrayBuf = doc.output('arraybuffer')
  const pdfBytes = new Uint8Array(arrayBuf)
  const dateSlug = new Date().toISOString().slice(0, 10)
  const filename = `equacroisees-${config.difficultyMode}-${puzzles.length}-${dict.print.filenameSlug}-${dateSlug}.pdf`

  return {
    puzzles,
    pdfBytes,
    totalPages,
    puzzlePages,
    solutionPages,
    filename,
  }
}
