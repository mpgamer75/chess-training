'use client';
// Mes parties : liste, filtres, import PGN ou FEN, calcul groupé de la précision, suppression avec annulation.
import { SectionBand } from '@/components/ui/SectionBand';
import { ClipboardText as ClipboardTextIcon } from '@phosphor-icons/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChartLineUp, DownloadSimple, Target, Trash, UploadSimple, Database, Desktop, MagnifyingGlass } from '@phosphor-icons/react';
import { ImportForm } from './ImportForm';
import { saveGames } from './saveGames';
import { progressText, runReview } from '@/lib/client/runReview';
import type { Analysis } from '@/lib/review';
import { getStore, type GameStore, type GameSummary, type NewGame } from '@/lib/client/store';
import { dedupKey, pgnToGame, withOpening, SITE_LABEL, timeClassLabel, type FoundGame, type ImportSite } from '@/lib/importGames';
import { Button, Panel, Segmented } from '@/components/ui/controls';
import { botElo, formatDate, myAccuracy, opponent, outcome, OUTCOME_SCORE } from '@/lib/gameFacts';

type Filter = 'all' | 'jouer' | 'import';

export function GamesList() {
  const router = useRouter();
  const [store, setStore] = useState<GameStore | null>(null);
  const [games, setGames] = useState<GameSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [importing, setImporting] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [undo, setUndo] = useState<GameSummary | null>(null);

  const load = useCallback(async () => {
    try {
      const s = await getStore();
      setStore(s);
      setGames(await s.list());
    } catch (e) {
      setError((e as Error).message);
      setGames([]);
    }
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => void load(), [load]);

  const shown = useMemo(() => (games ?? []).filter((g) => filter === 'all' || g.source === filter), [games, filter]);

  const todo = useMemo(() => shown.filter((g) => !g.analyzed), [shown]);

  const remove = async (g: GameSummary) => {
    // Suppression différée de 5 s : le temps d'annuler.
    setGames((l) => l?.filter((x) => x.id !== g.id) ?? null);
    setUndo(g);
  };
  useEffect(() => {
    if (!undo || !store) return;
    const t = setTimeout(() => {
      store.remove(undo.id).catch((e) => setError((e as Error).message));
      setUndo(null);
    }, 5000);
    return () => clearTimeout(t);
  }, [undo, store]);

  return (
    <div className="mx-auto max-w-[1520px] px-4 py-6 lg:px-8 lg:py-7">
      <SectionBand section="revue" icon={ClipboardTextIcon} title="Mes parties" lead={store ? (store.kind === 'neon' ? 'Enregistrées dans ta base Neon, avec leur analyse.' : "Enregistrées dans ce navigateur (aucune base configurée). Elles ne suivent pas sur un autre appareil.") : 'Chargement…'}>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setFetching((v) => !v)} aria-expanded={fetching}><MagnifyingGlass size={18} />Importer depuis chess.com ou Lichess</Button>
          <Button onClick={() => setImporting((v) => !v)} aria-expanded={importing}><UploadSimple size={18} />Importer un PGN ou une FEN</Button>
          <Link href="/analyse/precision?nouvelle=1" className="inline-flex h-11 items-center gap-2 rounded-md border border-rule-strong bg-sheet px-4 text-[15px] font-semibold hover:border-ink hover:text-ink"><Target size={18} />Précision sans enregistrer</Link>
        </div>
      </SectionBand>

      {fetching && (
        <SiteImportPanel
          known={games}
          onImported={(n) => { setNotice(n > 1 ? `${n} parties importées. Lance le calcul de leur précision ci-dessous.` : '1 partie importée. Lance le calcul de sa précision ci-dessous.'); void load(); }}
          onCancel={() => setFetching(false)}
        />
      )}
      {notice && <p role="status" className="mb-3 rounded-md bg-ok-tint px-3 py-2 text-ok">{notice}</p>}

      {importing && <ImportPanel onDone={(id) => router.push(`/revue/${id}?analyse=1`)} onCancel={() => setImporting(false)}
        onMany={(n, total, skipped) => {
          setImporting(false);
          const rest = [total - n ? `${total - n} déjà présente${total - n > 1 ? 's' : ''}` : '', skipped ? `${skipped} ignorée${skipped > 1 ? 's' : ''}` : ''].filter(Boolean).join(', ');
          setNotice(`${n} partie${n > 1 ? 's' : ''} importée${n > 1 ? 's' : ''}${rest ? ` (${rest})` : ''}.`);
          void load();
        }} />}

      {store && <BatchPanel store={store} todo={todo} onAnalyzed={(id, a) => setGames((l) => l?.map((g) => (g.id === id ? { ...g, analyzed: true, acc_w: a.acc.w, acc_b: a.acc.b, depth: a.depth, counts: a.counts } : g)) ?? null)} />}

      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <Segmented label="Filtrer" value={filter} onChange={setFilter} options={[{ value: 'all', label: 'Toutes' }, { value: 'jouer', label: 'Contre un bot' }, { value: 'import', label: 'Importées' }]} className="w-full sm:w-auto" />
        {store && (
          <span className="inline-flex items-center gap-1.5 text-sm text-muted">
            {store.kind === 'neon' ? <Database size={16} /> : <Desktop size={16} />}
            {games?.length ?? 0} partie{(games?.length ?? 0) > 1 ? 's' : ''}
          </span>
        )}
      </div>

      {error && <p role="alert" className="mb-3 rounded-md bg-danger-tint px-3 py-2 text-danger">{error}</p>}

      {games === null ? (
        <div className="grid gap-2" aria-busy="true">{[0, 1, 2, 3].map((k) => <div key={k} className="h-16 animate-pulse rounded-lg bg-sheet-2" />)}</div>
      ) : shown.length === 0 ? (
        <Panel className="grid place-items-center gap-3 px-6 py-12 text-center">
          <p className="text-lg font-semibold">Aucune partie pour l&apos;instant</p>
          <p className="max-w-[48ch] text-muted">Joue contre un bot : la partie est enregistrée à la fin, prête pour la revue. Tu peux aussi coller un PGN ou une FEN, par exemple une partie exportée de chess.com ou de Lichess.</p>
          <div className="flex gap-2">
            <Link href="/jouer" className="inline-flex h-11 items-center rounded-md bg-ink-fill px-5 font-semibold text-on-ink hover:bg-ink-hover">Jouer une partie</Link>
            <Button onClick={() => setImporting(true)}>Importer une partie</Button>
          </div>
        </Panel>
      ) : (
        <Panel className="overflow-hidden">
          <ul>
            {shown.map((g) => {
              const o = outcome(g);
              const acc = myAccuracy(g);
              // Sans couleur choisie, on montre la précision des deux joueurs.
              const both = !g.player_color && g.acc_w != null && g.acc_b != null ? `Blancs ${pct(g.acc_w)}, Noirs ${pct(g.acc_b)}` : null;
              const line = both ?? (acc != null ? `${pct(acc)} de précision` : null);
              const elo = botElo(g);
              return (
                <li key={g.id} className="flex items-center gap-3 border-b border-rule px-3 py-2.5 last:border-0 sm:px-4">
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-md text-[15px] font-extrabold ${o === 'win' ? 'bg-ok-tint text-ok' : o === 'loss' ? 'bg-danger-tint text-danger' : 'bg-sheet-2 text-muted'}`} aria-label={o ?? 'résultat inconnu'}>
                    {o ? OUTCOME_SCORE[o] : g.result === '*' ? '*' : '?'}
                  </span>
                  <Link href={`/revue/${g.id}`} className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">
                      {g.player_color ? `contre ${opponent(g)}` : `${g.white} contre ${g.black}`}
                      {elo == null && g.source === 'import' && <span className="ml-2 rounded-[3px] bg-sheet-2 px-1.5 py-0.5 text-[12px] font-semibold text-muted">importée</span>}
                    </span>
                    {line && <span className="block text-sm font-semibold tabular sm:hidden">{line}</span>}
                    <span className="block truncate text-sm text-muted">{g.opening ?? 'Ouverture non reconnue'} · {Math.ceil(g.ply_count / 2)} coups · {formatDate(g.created_at)}</span>
                  </Link>
                  <span className="hidden w-32 text-right sm:block">
                    {both ? <><span className="block text-sm font-bold tabular">Blancs {pct(g.acc_w!)}</span><span className="block text-sm font-bold tabular">Noirs {pct(g.acc_b!)}</span></> : acc != null ? <><span className="block font-bold tabular">{pct(acc)}</span><span className="block text-[12px] text-muted">précision</span></> : <span className="text-sm text-faint">non analysée</span>}
                  </span>
                  <Link href={`/revue/${g.id}${g.analyzed ? '' : '?analyse=1'}`} className="grid h-11 w-11 shrink-0 place-items-center rounded-md text-ink hover:bg-ink-tint" aria-label={g.analyzed ? 'Voir la revue' : "Lancer l'analyse"}>
                    <ChartLineUp size={20} />
                  </Link>
                  <button type="button" onClick={() => remove(g)} className="grid h-11 w-11 shrink-0 place-items-center rounded-md text-faint hover:bg-danger-tint hover:text-danger" aria-label="Supprimer la partie">
                    <Trash size={20} />
                  </button>
                </li>
              );
            })}
          </ul>
        </Panel>
      )}

      {undo && (
        <div role="status" className="fixed inset-x-4 bottom-[calc(76px+env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-md items-center justify-between gap-3 rounded-lg bg-[#1b2240] px-4 py-3 text-white shadow-lift lg:bottom-6">
          <span>Partie supprimée.</span>
          <button type="button" className="h-9 rounded-md px-3 font-semibold text-[#a5b6ff] hover:bg-white/10" onClick={() => { setGames((l) => (l ? [undo, ...l].sort((a, b) => b.created_at.localeCompare(a.created_at)) : l)); setUndo(null); }}>Annuler</button>
        </div>
      )}
    </div>
  );
}

function ImportPanel({ onDone, onMany, onCancel }: { onDone: (id: string) => void; onMany: (added: number, total: number, skipped: number) => void; onCancel: () => void }) {
  const onGames = async (games: NewGame[], skipped: number) => {
    const store = await getStore();
    if (games.length === 1) return onDone(await store.create(await withOpening(games[0])));
    onMany(await saveGames(store, games), games.length, skipped);
  };
  return (
    <Panel className="mb-5 p-4">
      <ImportForm submitLabel="Importer et analyser" icon={<DownloadSimple size={18} />} defaultColor="w" onGames={onGames} onCancel={onCancel} />
      <p className="mt-3 text-sm text-muted">Un fichier de plusieurs parties est accepté, jusqu&apos;à 50 à la fois. Pour voir la précision sans enregistrer : <Link href="/analyse/precision?nouvelle=1" className="font-semibold text-ink underline underline-offset-2">mode Précision</Link>.</p>
    </Panel>
  );
}

/* ---------- Calcul groupé de la précision ---------- */
type BatchState = { n: number; total: number; label: string; text: string };

function BatchPanel({ todo, store, onAnalyzed }: { todo: GameSummary[]; store: GameStore; onAnalyzed: (id: string, a: Analysis) => void }) {
  const [state, setState] = useState<BatchState | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);

  const start = async () => {
    const ctl = new AbortController();
    abort.current = ctl;
    setMessage(null);
    const list = [...todo];
    let done = 0;
    let failed = 0;
    for (const [i, s] of list.entries()) {
      const label = `${s.white} contre ${s.black}`;
      setState({ n: i + 1, total: list.length, label, text: 'Chargement de la partie…' });
      try {
        const g = await store.get(s.id);
        if (ctl.signal.aborted) break;
        if (!g || !g.moves.length) {
          failed++;
          continue;
        }
        const a = await runReview(g, 14, (p) => { if (!ctl.signal.aborted) setState({ n: i + 1, total: list.length, label, text: progressText(p) }); }, ctl.signal);
        await store.saveAnalysis(s.id, a);
        done++;
        onAnalyzed(s.id, a);
      } catch (e) {
        if ((e as Error).name === 'AbortError') break;
        failed++;
        // Deux échecs sans aucune réussite : le moteur ou la base ne répond pas, inutile d'insister.
        if (failed >= 2 && done === 0) {
          setMessage(`Calcul arrêté : ${(e as Error).message}`);
          setState(null);
          return;
        }
      }
    }
    setState(null);
    setMessage(`${done} partie${done > 1 ? 's' : ''} analysée${done > 1 ? 's' : ''}.${failed ? ` ${failed} en échec : ouvre-la pour réessayer.` : ''}`);
  };

  if (!todo.length && !state && !message) return null;
  return (
    <Panel className="mb-4 p-4" aria-label="Précision des parties">
      {state ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1 basis-60">
            <p className="truncate font-semibold">Partie {state.n} sur {state.total} : {state.label}</p>
            <p className="text-sm text-muted tabular">{state.text}</p>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-sheet-2" role="progressbar" aria-label="Parties analysées" aria-valuemin={0} aria-valuemax={state.total} aria-valuenow={state.n - 1}>
              <div className="h-full rounded-full bg-ink-fill transition-[width] duration-200" style={{ width: `${((state.n - 1) / state.total) * 100}%` }} />
            </div>
          </div>
          <Button onClick={() => abort.current?.abort()}>Arrêter</Button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1 basis-60">
            {message && <p role="status" className="font-semibold">{message}</p>}
            {todo.length > 0 && <p className="text-[15px]"><span className="font-semibold">{todo.length} partie{todo.length > 1 ? 's' : ''} sans précision.</span> <span className="text-muted">Garde cette page ouverte pendant le calcul.</span></p>}
          </div>
          {todo.length > 0 && <Button variant="primary" onClick={start}><ChartLineUp size={18} />Calculer la précision</Button>}
        </div>
      )}
    </Panel>
  );
}

const pct = (v: number) => `${v.toFixed(1).replace('.', ',')}\u00a0%`;

/* ---------- Import direct depuis chess.com ou Lichess ---------- */
const LAST_KEY = 'ee.import.last';
type Found = FoundGame & { key: string | null; dup: boolean };

function readLast(): { site: ImportSite; user: string } {
  try {
    const v = JSON.parse(localStorage.getItem(LAST_KEY) || 'null');
    if (v && (v.site === 'chesscom' || v.site === 'lichess') && typeof v.user === 'string') return v;
  } catch {
    /* rien */
  }
  return { site: 'chesscom', user: '' };
}

const RESULT_LABEL: Record<string, string> = { '1-0': '1-0', '0-1': '0-1', '1/2-1/2': '½-½', '*': '*' };

function SiteImportPanel({ known, onImported, onCancel }: { known: GameSummary[] | null; onImported: (n: number) => void; onCancel: () => void }) {
  const [site, setSite] = useState<ImportSite>('chesscom');
  const [user, setUser] = useState('');
  const [found, setFound] = useState<Found[] | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const last = readLast();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSite(last.site);
    setUser(last.user);
  }, []);

  const knownKeys = useMemo(() => new Set((known ?? []).map(dedupKey)), [known]);

  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = user.trim();
    setError(null);
    setFound(null);
    if (!/^[A-Za-z0-9_-]{2,30}$/.test(name)) return setError('Pseudo invalide : 2 à 30 caractères, lettres, chiffres, _ ou -.');
    try {
      localStorage.setItem(LAST_KEY, JSON.stringify({ site, user: name }));
    } catch {
      /* rien */
    }
    setLoading(true);
    try {
      let code = '';
      try {
        code = localStorage.getItem('ee.accessCode') || '';
      } catch {
        /* rien */
      }
      const r = await fetch(`/api/import?site=${site}&user=${encodeURIComponent(name)}&max=20`, { headers: { 'x-access-code': code } });
      const j = await r.json().catch(() => ({}));
      if (r.status === 401) throw new Error("Code d'accès requis. Ouvre une partie enregistrée pour le saisir, puis relance la recherche.");
      if (!r.ok) throw new Error(j.error || `Erreur ${r.status}. Réessaie.`);
      const list: Found[] = (j.games as FoundGame[]).map((g) => {
        const p = pgnToGame(g.pgn, g.playerColor);
        const key = p.ok ? dedupKey({ white: p.game.white, black: p.game.black, result: p.game.result, ply_count: p.game.moves.length }) : null;
        return { ...g, key, dup: key != null && knownKeys.has(key) };
      });
      setFound(list);
      setPicked(new Set(list.filter((g) => g.key && !g.dup).map((g) => g.id)));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const toggle = (id: string) => setPicked((s) => {
    const n = new Set(s);
    if (n.has(id)) n.delete(id);
    else n.add(id);
    return n;
  });

  const importSelected = async () => {
    if (!found) return;
    setError(null);
    setSaving(true);
    let n = 0;
    try {
      const store = await getStore();
      for (const g of found) {
        if (!picked.has(g.id) || g.dup) continue;
        const p = pgnToGame(g.pgn, g.playerColor);
        if (!p.ok) continue;
        await store.create(await withOpening(p.game));
        n++;
        setFound((l) => l?.map((x) => (x.id === g.id ? { ...x, dup: true } : x)) ?? null);
      }
      setPicked(new Set());
      if (n) onImported(n);
    } catch (err) {
      setError(`${(err as Error).message}${n ? ` (${n} partie${n > 1 ? 's' : ''} importée${n > 1 ? 's' : ''} avant l'erreur)` : ''}`);
      if (n) onImported(n);
    } finally {
      setSaving(false);
    }
  };

  const selectable = found?.filter((g) => g.key && !g.dup) ?? [];
  const count = selectable.filter((g) => picked.has(g.id)).length;

  return (
    <Panel className="mb-5 p-4">
      <form onSubmit={search} className="flex flex-wrap items-end gap-3">
        <div className="grid gap-1.5">
          <span className="text-sm font-semibold text-muted">Site</span>
          <Segmented label="Site" value={site} onChange={setSite} options={[{ value: 'chesscom', label: 'chess.com' }, { value: 'lichess', label: 'Lichess' }]} />
        </div>
        <label className="grid min-w-[200px] flex-1 gap-1.5 text-sm font-semibold text-muted">
          Pseudo
          <input value={user} onChange={(e) => setUser(e.target.value)} required maxLength={30} autoComplete="off" spellCheck={false} placeholder={site === 'chesscom' ? 'Ton pseudo chess.com' : 'Ton pseudo Lichess'}
            className="h-11 rounded-md border border-rule-strong bg-paper px-3 text-base font-normal text-text outline-none focus:border-ink" />
        </label>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={onCancel}>Fermer</Button>
          <Button variant="primary" type="submit" disabled={loading}><MagnifyingGlass size={18} />{loading ? 'Recherche…' : 'Chercher mes parties'}</Button>
        </div>
      </form>
      <p className="mt-2 text-sm text-muted">Les parties publiques les plus récentes. Ta couleur est reconnue grâce au pseudo.</p>

      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}

      {loading && <div className="mt-3 grid gap-2" aria-busy="true">{[0, 1, 2].map((k) => <div key={k} className="h-12 animate-pulse rounded-md bg-sheet-2" />)}</div>}

      {found && !loading && (found.length === 0 ? (
        <p className="mt-4 text-center font-semibold">Aucune partie trouvée.</p>
      ) : (
        <div className="mt-4">
          <ul className="max-h-[420px] overflow-y-auto rounded-md border border-rule">
            {found.map((g) => {
              const disabled = !g.key || g.dup;
              return (
                <li key={g.id} className="border-b border-rule last:border-0">
                  <label className={`flex items-center gap-3 px-3 py-2 ${disabled ? 'opacity-60' : 'cursor-pointer hover:bg-sheet-2'}`}>
                    <input type="checkbox" className="h-5 w-5 shrink-0 accent-ink" checked={!disabled && picked.has(g.id)} disabled={disabled} onChange={() => toggle(g.id)} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">
                        <span className={g.playerColor === 'w' ? 'underline decoration-2 underline-offset-2' : ''}>{g.white}</span> contre <span className={g.playerColor === 'b' ? 'underline decoration-2 underline-offset-2' : ''}>{g.black}</span>
                      </span>
                      <span className="block truncate text-sm text-muted">
                        {RESULT_LABEL[g.result]} · {formatDate(g.date)} · {timeClassLabel(g.timeClass) || 'Cadence inconnue'}
                        {g.dup ? ' · déjà importée' : !g.key ? ' · PGN illisible' : g.playerColor == null ? ' · couleur non reconnue' : ''}
                      </span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm text-muted">{count} partie{count > 1 ? 's' : ''} sélectionnée{count > 1 ? 's' : ''} sur {SITE_LABEL[found[0].site]}</span>
            <Button variant="primary" onClick={importSelected} disabled={saving || count === 0}><DownloadSimple size={18} />{saving ? 'Import…' : 'Importer la sélection'}</Button>
          </div>
        </div>
      ))}
    </Panel>
  );
}
