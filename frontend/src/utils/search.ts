/** Normalise un texte pour la recherche : espaces retirés, minuscules et sans accents. */
export function normalizeSearch(value?: string | null): string {
  return (value ?? '')
    .trim()
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

/** Vrai si `text` contient `term` sans tenir compte de la casse ni des accents. */
export function matchesSearch(text: string | null | undefined, term: string): boolean {
  return normalizeSearch(text).includes(normalizeSearch(term))
}
