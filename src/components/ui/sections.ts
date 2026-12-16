// Une couleur de copie carbone par section. Sert au rail, aux bandeaux et aux pastilles.
export type Section = 'jouer' | 'cours' | 'exo' | 'revue' | 'ouv' | 'mats' | 'parties' | 'analyse';

export const ROUTE_SECTION: Record<string, Section> = {
  '/': 'jouer',
  '/jouer': 'jouer',
  '/cours': 'cours',
  '/exercices': 'exo',
  '/revue': 'revue',
  '/stats': 'revue',
  '/ouvertures': 'ouv',
  '/mats': 'mats',
  '/parties': 'parties',
  '/analyse': 'analyse',
};

/** Variables CSS d'une section, à poser en style sur un conteneur. */
export const secVars = (s: Section) => ({ ['--sec' as string]: `var(--sec-${s})`, ['--sec-tint' as string]: `var(--sec-${s}-tint)` });

/** Bande d'Elo d'un bot : couleur et libellé. */
export function eloBand(elo: number) {
  if (elo < 1000) return { n: 1, label: 'Débutant', color: 'var(--band-1)', ink: 'var(--band-1-ink)' };
  if (elo < 1600) return { n: 2, label: 'Club', color: 'var(--band-2)', ink: 'var(--band-2-ink)' };
  if (elo < 2200) return { n: 3, label: 'Expert', color: 'var(--band-3)', ink: 'var(--band-3-ink)' };
  if (elo < 2800) return { n: 4, label: 'Maître', color: 'var(--band-4)', ink: 'var(--band-4-ink)' };
  return { n: 5, label: 'Moteur', color: 'var(--band-5)', ink: 'var(--band-5-ink)' };
}
