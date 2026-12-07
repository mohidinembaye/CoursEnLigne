import { describe, expect, it } from 'vitest'
import { escapeLike, normalizeSearchTerm } from './search.js'

describe('normalizeSearchTerm', () => {
  it('met en minuscules et retire les accents', () => {
    expect(normalizeSearchTerm('  SÉCURITÉ Données  ')).toBe('securite donnees')
    expect(normalizeSearchTerm('Œuvre Ça')).toBe('oeuvre ca')
    expect(normalizeSearchTerm(undefined)).toBe('')
  })

  it('échappe les jokers LIKE', () => {
    expect(escapeLike('100%_a\\b')).toBe('100\\%\\_a\\\\b')
  })
})
