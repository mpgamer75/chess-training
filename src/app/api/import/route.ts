import { checkAccessSlow, handle, HttpError, json } from '@/lib/server/db';
import { clampMax, fromChessCom, isImportSite, isValidUsername, parseLichessNdjson, type FoundGame } from '@/lib/importGames';

// GET /api/import?site=chesscom|lichess&user=<pseudo>&max=10 : dernières parties publiques du joueur.
// Appel fait par le serveur : la CSP du navigateur limite connect-src à 'self'. N'utilise pas la base.
const UA = 'echiquier-ecole/2.0';
const TIMEOUT_MS = 8000;

async function get(url: string, accept = 'application/json'): Promise<Response> {
  let r: Response;
  try {
    r = await fetch(url, { headers: { 'user-agent': UA, accept }, signal: AbortSignal.timeout(TIMEOUT_MS), cache: 'no-store' });
  } catch (e) {
    if ((e as Error).name === 'TimeoutError') throw new HttpError(504, 'Le site ne répond pas. Réessaie dans un instant.');
    throw new HttpError(502, 'Impossible de joindre le site. Vérifie ta connexion puis réessaie.');
  }
  if (r.status === 404) throw new HttpError(404, 'Joueur introuvable. Vérifie le pseudo et le site choisi.');
  if (r.status === 429) throw new HttpError(429, 'Le site limite les demandes. Réessaie dans une minute.');
  if (!r.ok) throw new HttpError(502, `Le site a répondu par une erreur (${r.status}). Réessaie plus tard.`);
  return r;
}

async function chessCom(user: string, max: number): Promise<FoundGame[]> {
  const base = `https://api.chess.com/pub/player/${encodeURIComponent(user.toLowerCase())}`;
  const { archives } = (await (await get(`${base}/games/archives`)).json()) as { archives?: unknown };
  const list = Array.isArray(archives) ? archives.filter((a): a is string => typeof a === 'string' && a.startsWith(`${base}/games/`)) : [];
  const out: FoundGame[] = [];
  // Du mois le plus récent vers les plus anciens, au plus 3 mois.
  for (const url of list.slice(-3).reverse()) {
    const month = fromChessCom(await (await get(url)).json(), user).sort((a, b) => b.date.localeCompare(a.date));
    out.push(...month);
    if (out.length >= max) break;
  }
  return out.slice(0, max);
}

async function lichess(user: string, max: number): Promise<FoundGame[]> {
  const url = `https://lichess.org/api/games/user/${encodeURIComponent(user)}?max=${max}&pgnInJson=true&clocks=false&evals=false&opening=true`;
  const text = await (await get(url, 'application/x-ndjson')).text();
  return parseLichessNdjson(text, user).slice(0, max);
}

export function GET(request: Request) {
  return handle(async () => {
    await checkAccessSlow(request);
    const u = new URL(request.url);
    const site = u.searchParams.get('site');
    const user = u.searchParams.get('user');
    if (!isImportSite(site)) throw new HttpError(400, 'Site inconnu. Choisis chess.com ou Lichess.');
    if (!isValidUsername(user)) throw new HttpError(400, 'Pseudo invalide : 2 à 30 caractères, lettres, chiffres, _ ou -.');
    const max = clampMax(u.searchParams.get('max'));
    const games = site === 'chesscom' ? await chessCom(user, max) : await lichess(user, max);
    return json({ games });
  });
}
