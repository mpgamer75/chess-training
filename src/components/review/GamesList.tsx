'use client';
// Mes parties : liste, filtres, import PGN, suppression avec annulation.
import { SectionBand } from '@/components/ui/SectionBand';
import { ClipboardText as ClipboardTextIcon } from '@phosphor-icons/react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChartLineUp, DownloadSimple, Trash, UploadSimple, Database, Desktop, MagnifyingGlass } from '@phosphor-icons/react';
import { getStore, type GameStore, type GameSummary } from '@/lib/client/store';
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
          <Button onClick={() => setImporting((v) => !v)} aria-expanded={importing}><UploadSimple size={18} />Importer un PGN</Button>
        </div>
      </SectionBand>

      {fetching && (
        <SiteImportPanel
          known={games}
          onImported={(n) => { setNotice(n > 1 ? `${n} parties importées. Ouvre-en une pour lancer l'analyse.` : "1 partie importée. Ouvre-la pour lancer l'analyse."); void load(); }}
          onCancel={() => setFetching(false)}
        />
      )}
      {notice && <p role="status" className="mb-3 rounded-md bg-ok-tint px-3 py-2 text-ok">{notice}</p>}

      {importing && <ImportPanel onDone={(id) => router.push(`/revue/${id}?analyse=1`)} onCancel={() => setImporting(false)} />}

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
          <p className="max-w-[48ch] text-muted">Joue contre un bot : la partie est enregistrée à la fin, prête pour la revue. Tu peux aussi coller un PGN exporté de chess.com ou de Lichess.</p>
          <div className="flex gap-2">
            <Link href="/jouer" className="inline-flex h-11 items-center rounded-md bg-ink-fill px-5 font-semibold text-on-ink hover:bg-ink-hover">Jouer une partie</Link>
            <Button onClick={() => setImporting(true)}>Importer un PGN</Button>
          </div>
        </Panel>
      ) : (
        <Panel className="overflow-hidden">
          <ul>
            {shown.map((g) => {
              const o = outcome(g);
              const acc = myAccuracy(g);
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
                    <span className="block truncate text-sm text-muted">{g.opening ?? 'Ouverture non reconnue'} · {Math.ceil(g.ply_count / 2)} coups · {formatDate(g.created_at)}</span>
                  </Link>
                  <span className="hidden w-24 text-right sm:block">
                    {acc != null ? <><span className="block font-bold tabular">{acc.toFixed(1).replace('.', ',')} %</span><span className="block text-[12px] text-muted">précision</span></> : <span className="text-sm text-faint">non analysée</span>}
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

function ImportPanel({ onDone, onCancel }: { onDone: (id: string) => void; onCancel: () => void }) {
  const [pgn, setPgn] = useState('');
  const [color, setColor] = useState<'w' | 'b' | 'none'>('w');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsed = pgnToGame(pgn, color === 'none' ? null : color);
    if (!parsed.ok) return setError(parsed.error);
    setBusy(true);
    try {
      const store = await getStore();
      onDone(await store.create(await withOpening(parsed.game)));
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };
  return (
    <Panel className="mb-5 p-4">
      <form onSubmit={submit} className="grid gap-3">
        <label className="grid gap-1.5 font-medium">
          PGN de la partie
          <textarea value={pgn} onChange={(e) => setPgn(e.target.value)} rows={7} required placeholder={'[Event "Live Chess"]\n[White "…"]\n\n1. e4 e5 2. Nf3 …'}
            className="rounded-md border border-rule-strong bg-paper p-3 font-mono text-sm leading-relaxed outline-none focus:border-ink" />
          <span className="text-sm font-normal text-muted">Sur chess.com : partie terminée, bouton Partager, onglet PGN, copier. Les horloges et variantes sont ignorées.</span>
        </label>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="grid gap-1.5">
            <span className="text-sm font-semibold text-muted">Je jouais</span>
            <Segmented label="Je jouais" value={color} onChange={setColor} options={[{ value: 'w', label: 'Blancs' }, { value: 'b', label: 'Noirs' }, { value: 'none', label: 'Aucun' }]} />
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={onCancel}>Annuler</Button>
            <Button variant="primary" type="submit" disabled={busy}><DownloadSimple size={18} />{busy ? 'Import…' : 'Importer et analyser'}</Button>
          </div>
        </div>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      </form>
    </Panel>
  );
}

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
