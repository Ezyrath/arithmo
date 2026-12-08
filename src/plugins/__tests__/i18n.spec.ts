import { beforeEach, describe, expect, it } from 'vitest'
import { generatePuzzle } from '@/engine/generator'
import { computeSmartHint } from '@/engine/solver'
import { DEFAULT_LOCALE, messages, SUPPORTED_LOCALES } from '@/locales'
import { generateBookletPdf } from '@/pdf/pdfBooklet'
import i18n, { getInitialLocale, LOCALE_STORAGE_KEY, setAppLocale } from '@/plugins/i18n'

function flattenEntries (obj: Record<string, unknown>, prefix = ''): Map<string, string> {
  const result = new Map<string, string>()
  for (const [k, v] of Object.entries(obj)) {
    const nextKey = prefix ? `${prefix}.${k}` : k
    if (v !== null && typeof v === 'object') {
      for (const [childK, childV] of flattenEntries(v as Record<string, unknown>, nextKey)) {
        result.set(childK, childV)
      }
    } else {
      result.set(nextKey, String(v))
    }
  }
  return result
}

function extractPlaceholders (template: string): string[] {
  const matches = template.match(/\{(\w+)\}/g) ?? []
  return matches.toSorted()
}

describe('Vue I18n Configuration, Key Parity & Localized PDF/Hints', () => {
  beforeEach(() => {
    localStorage.clear()
    setAppLocale(DEFAULT_LOCALE)
  })

  it('supports fr, en, es, de with French as default locale', () => {
    expect(DEFAULT_LOCALE).toBe('fr')
    expect(SUPPORTED_LOCALES.map(l => l.code)).toEqual(['fr', 'en', 'es', 'de'])
  })

  it('enforces 100% recursive key parity and placeholder parity across all 4 locales', () => {
    const frFlat = flattenEntries(messages.fr as unknown as Record<string, unknown>)
    expect(frFlat.size).toBeGreaterThan(100)

    for (const localeMeta of SUPPORTED_LOCALES) {
      const targetFlat = flattenEntries(messages[localeMeta.code] as unknown as Record<string, unknown>)
      expect([...targetFlat.keys()].toSorted(), `Key set mismatch for ${localeMeta.code}`)
        .toEqual([...frFlat.keys()].toSorted())

      for (const [key, frVal] of frFlat.entries()) {
        const targetVal = targetFlat.get(key)!
        expect(targetVal.trim().length, `Empty translation at ${localeMeta.code}.${key}`).toBeGreaterThan(0)
        expect(
          extractPlaceholders(targetVal),
          `Placeholder mismatch at ${localeMeta.code}.${key}`,
        ).toEqual(extractPlaceholders(frVal))
      }
    }
  })

  it('switches locale dynamically, updates <html lang> and document.title, and persists in localStorage', () => {
    for (const lang of ['en', 'es', 'de', 'fr'] as const) {
      setAppLocale(lang)
      expect(i18n.global.locale.value).toBe(lang)
      expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe(lang)
      expect(document.documentElement.lang).toBe(lang)
      expect(document.title).toBe(messages[lang].app.documentTitle)
    }
  })

  it('detects browser language when no preference is stored and defaults safely', () => {
    localStorage.removeItem(LOCALE_STORAGE_KEY)
    delete (window as unknown as { Cypress?: unknown }).Cypress

    const originalNavigator = window.navigator
    try {
      for (const [navLang, expected] of [
        ['en-US', 'en'],
        ['es-MX', 'es'],
        ['de-DE', 'de'],
        ['fr-FR', 'fr'],
        ['ja-JP', 'fr'],
      ] as const) {
        Object.defineProperty(window, 'navigator', {
          value: { language: navLang },
          configurable: true,
        })
        expect(getInitialLocale()).toBe(expected)
      }
    } finally {
      Object.defineProperty(window, 'navigator', {
        value: originalNavigator,
        configurable: true,
      })
    }
  })

  it('localizes pedagogical smart hints and vector PDF booklets across languages', () => {
    const puzzle = generatePuzzle({
      difficulty: 'easy',
      precedence: 'standard',
      seed: 'I18N-HINT-PDF',
    })

    setAppLocale('en')
    const enHint = computeSmartHint(puzzle, {})
    expect(enHint).not.toBeNull()
    expect(enHint!.explanation).toMatch(/row|column/)

    const enPdf = generateBookletPdf({
      title: '',
      puzzlePageCount: 1,
      puzzlesPerPage: 2,
      difficultyMode: 'easy',
      precedence: 'standard',
      showNumberBank: true,
      baseSeed: 'I18N-PDF-EN',
      locale: 'en',
    })
    expect(enPdf.filename).toContain('-grids-')
    expect(enPdf.pdfBytes.byteLength).toBeGreaterThan(1500)

    setAppLocale('de')
    const deHint = computeSmartHint(puzzle, {})
    expect(deHint!.explanation).toMatch(/Zeile|Spalte/)

    const dePdf = generateBookletPdf({
      title: '',
      puzzlePageCount: 1,
      puzzlesPerPage: 2,
      difficultyMode: 'easy',
      precedence: 'standard',
      showNumberBank: true,
      baseSeed: 'I18N-PDF-DE',
      locale: 'de',
    })
    expect(dePdf.filename).toContain('-raetsel-')
  })
})
