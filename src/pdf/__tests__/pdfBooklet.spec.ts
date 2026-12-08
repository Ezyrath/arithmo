import { describe, expect, it } from 'vitest'
import {
  generateBookletPdf,
  resolvePuzzleDifficulty,
  sanitizePdfText,
} from '../pdfBooklet'

describe('Vector PDF Booklet Generator', () => {
  it('generates a multi-page PDF booklet with solutions appended on the final page', () => {
    const booklet = generateBookletPdf({
      title: 'Cahier d’ÉquaCroisées de Grand-Père',
      puzzlePageCount: 3,
      puzzlesPerPage: 2,
      difficultyMode: 'progressive',
      precedence: 'standard',
      showNumberBank: true,
      baseSeed: 'PDF-TEST-SEED',
    })

    expect(booklet.puzzles.length).toBe(6)
    expect(booklet.puzzlePages).toBe(3)
    expect(booklet.solutionPages).toBe(1)
    expect(booklet.totalPages).toBe(4)
    expect(booklet.pdfBytes.byteLength).toBeGreaterThan(2500)

    // Verify PDF magic header "%PDF-"
    const header = new TextDecoder().decode(booklet.pdfBytes.slice(0, 5))
    expect(header).toBe('%PDF-')
  })

  it('scales progressive difficulty cleanly across booklet index', () => {
    expect(resolvePuzzleDifficulty('progressive', 0, 8)).toBe('easy')
    expect(resolvePuzzleDifficulty('progressive', 2, 8)).toBe('medium')
    expect(resolvePuzzleDifficulty('progressive', 4, 8)).toBe('hard')
    expect(resolvePuzzleDifficulty('progressive', 7, 8)).toBe('expert')
  })

  it('sanitizes non-WinAnsi typographic punctuation for clean jsPDF rendering', () => {
    expect(sanitizePdfText('5 − 3 — Cahier d’ÉquaCroisées…')).toBe('5 - 3 - Cahier d\'ÉquaCroisées...')
  })
})
