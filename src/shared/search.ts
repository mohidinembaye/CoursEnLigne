import { Op, Sequelize, type WhereOptions } from 'sequelize'

type SqlExpr = ReturnType<typeof Sequelize.fn> | ReturnType<typeof Sequelize.col>

/** Correspondances accentuées (minuscules) → lettre de base. */
const ACCENT_MAP: ReadonlyArray<readonly [string, string]> = [
  ['à', 'a'], ['â', 'a'], ['ä', 'a'], ['á', 'a'], ['ã', 'a'],
  ['é', 'e'], ['è', 'e'], ['ê', 'e'], ['ë', 'e'],
  ['î', 'i'], ['ï', 'i'], ['í', 'i'],
  ['ô', 'o'], ['ö', 'o'], ['ó', 'o'], ['õ', 'o'],
  ['ù', 'u'], ['û', 'u'], ['ü', 'u'], ['ú', 'u'],
  ['ç', 'c'], ['ñ', 'n'], ['ÿ', 'y'],
  ['œ', 'oe'], ['æ', 'ae'],
]

/** Normalise un terme : espaces retirés, minuscules et sans accents. */
export function normalizeSearchTerm(value?: string | null): string {
  return (value ?? '')
    .trim()
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

/** Échappe les jokers SQL LIKE (%, _ et \) d’un terme saisi par l’utilisateur. */
export function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&')
}

/** LOWER(colonne) puis retrait des accents via REPLACE (portable MySQL / PostgreSQL). */
function normalizedColumn(column: string): SqlExpr {
  let expr: SqlExpr = Sequelize.fn('LOWER', Sequelize.col(column))
  for (const [from, to] of ACCENT_MAP) {
    expr = Sequelize.fn('REPLACE', expr, from, to)
  }
  return expr
}

/**
 * Condition LIKE insensible à la casse et aux accents :
 * colonne normalisée LIKE '%terme normalisé%'.
 */
export function caseInsensitiveLike(column: string, term: string): WhereOptions {
  const pattern = `%${escapeLike(normalizeSearchTerm(term))}%`
  return Sequelize.where(normalizedColumn(column), { [Op.like]: pattern })
}
