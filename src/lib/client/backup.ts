// Sauvegarde de la progression gardée dans ce navigateur (leçons, exercices, erreurs à revoir, réglages, parties locales).
// Elle permet de passer d'un appareil à l'autre, ou de l'iPhone (application installée) à Safari, qui ne partagent pas leur stockage.

/** Clés jamais exportées : le code d'accès est un secret. */
const EXCLUDED = new Set(['ee.accessCode']);
const PREFIX = 'ee.';

export interface Backup {
  app: 'echiquier-ecole';
  v: 1;
  at: string;
  data: Record<string, string>;
}

/** Pure : choisit les clés à exporter. */
export function pickKeys(entries: [string, string][]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of entries) if (k.startsWith(PREFIX) && !EXCLUDED.has(k)) out[k] = v;
  return out;
}

/** Pure : vérifie un fichier de sauvegarde et renvoie les paires à écrire, ou un message d'erreur. */
export function parseBackup(text: string): { data: Record<string, string> } | { error: string } {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { error: "Ce fichier n'est pas une sauvegarde valide (JSON illisible)." };
  }
  const b = raw as Partial<Backup>;
  if (!b || b.app !== 'echiquier-ecole' || b.v !== 1 || typeof b.data !== 'object' || !b.data) {
    return { error: "Ce fichier n'est pas une sauvegarde d'Échiquier école." };
  }
  const data: Record<string, string> = {};
  for (const [k, v] of Object.entries(b.data)) {
    if (typeof v !== 'string' || !k.startsWith(PREFIX) || EXCLUDED.has(k)) continue;
    data[k] = v;
  }
  if (!Object.keys(data).length) return { error: 'Cette sauvegarde est vide.' };
  return { data };
}

export function exportBackup(): Backup {
  const entries: [string, string][] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k) entries.push([k, localStorage.getItem(k) ?? '']);
  }
  return { app: 'echiquier-ecole', v: 1, at: new Date().toISOString(), data: pickKeys(entries) };
}

/** Écrit la sauvegarde. Les clés absentes du fichier sont gardées. */
export function importBackup(data: Record<string, string>): number {
  let n = 0;
  for (const [k, v] of Object.entries(data)) {
    localStorage.setItem(k, v);
    n++;
  }
  window.dispatchEvent(new Event('ee-progress'));
  return n;
}
