'use client';
// Explorateur : joue des coups des deux camps, l'app nomme l'ouverture et propose les suites connues.
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Chess } from 'chess.js';
import { ArrowCounterClockwise, ArrowsClockwise, MagnifyingGlass, MagnifyingGlassPlus, Robot } from '@phosphor-icons/react';
import { Board, type BoardMove } from '@/components/board/Board';
import { Stage } from '@/components/game/Stage';
import { OpeningTag } from '@/components/game/OpeningTag';
import { MoveStrip, NavButtons } from '@/components/play/PlayClient';
import { useKeyNav } from '@/components/game/useKeyNav';
import { Button, Panel } from '@/components/ui/controls';
import { GUIDES } from '@/content/guides';
import { OPENINGS } from '@/content/openings';
import { LineBook, repertoireLines } from '@/lib/lineBook';
import { fr, START_FEN, tryMove } from '@/lib/chess';
import { loadLines, plain } from '@/lib/openingBook';
import { useOpening, useOpeningBook } from '@/lib/client/useOpening';
import { soundForMove } from '@/lib/sound';

const MAX_RESULTS = 40;
let appBook: LineBook | null = null;
const appLines = () => (appBook ??= new LineBook(repertoireLines([...GUIDES.map((g) => `guide:${g.id}`), ...OPENINGS.map((o) => o.id)])));

export function ExplorerClient() {
  const params = useSearchParams();
  const [moves, setMoves] = useState<string[]>([]);
  const [ply, setPly] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [q, setQ] = useState('');
  const [lines, setLines] = useState<string[] | null>(null);
  const book = useOpeningBook();

  const load = useCallback((sans: string[]) => {
    const c = new Chess();
    const ok: string[] = [];
    for (const s of sans) {
      const m = tryMove(c, s);
      if (!m) break;
      ok.push(m.san);
    }
    setMoves(ok);
    setPly(ok.length);
  }, []);
  // Ligne passée dans l'adresse (?coups=d4_d5_Bf4) et recherche (?q=) : lues une fois.
  useEffect(() => {
    const m = params.get('coups');
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (m) load(m.split(/[_ ]/).slice(0, 60));
    setQ(params.get('q') ?? '');
  }, [params, load]);
  useEffect(() => {
    if (q.trim().length >= 2 && !lines) loadLines().then(setLines).catch(() => { /* recherche indisponible hors ligne */ });
  }, [q, lines]);

  const fens = useMemo(() => {
    const c = new Chess(START_FEN);
    const out = [{ fen: c.fen(), last: null as [string, string] | null }];
    for (const s of moves) {
      const m = tryMove(c, s);
      if (!m) break;
      out.push({ fen: c.fen(), last: [m.from, m.to] });
    }
    return out;
  }, [moves]);
  const pos = fens[Math.min(ply, fens.length - 1)];
  const shown = useMemo(() => moves.slice(0, ply), [moves, ply]);
  const opening = useOpening(shown);
  // Les suites du livre, complétées par celles des guides et des lignes commentées de l'app.
  const next = useMemo(() => {
    if (!book) return [];
    const known = book.continuations(pos.fen);
    const ours = appLines().moves(pos.fen).filter((san) => !known.some((k) => k.san === san));
    return [...known.map((k) => ({ san: k.san, text: k.name?.name ?? 'suite connue, sans nom propre' })), ...ours.map((san) => ({ san, text: "suite jouée dans un guide ou une ligne de l'app" }))];
  }, [book, pos.fen]);
  const nav = useCallback((p: number) => setPly(Math.max(0, Math.min(moves.length, p))), [moves.length]);
  useKeyNav(ply, moves.length, nav);

  const play = (san: string | BoardMove) => {
    const m = tryMove(new Chess(pos.fen), san);
    if (!m) return;
    soundForMove(m);
    if (moves[ply] !== m.san) setMoves([...shown, m.san]);
    setPly(ply + 1);
  };

  const results = useMemo(() => {
    const words = plain(q).split(/\s+/).filter(Boolean);
    if (!book || !lines || q.trim().length < 2) return null;
    return book.names.map((n, i) => ({ n, line: lines[i] })).filter(({ n }) => {
      const t = plain(`${n.eco} ${n.name}`);
      return words.every((w) => t.includes(w));
    });
  }, [q, book, lines]);

  return (
    <Stage
      top={<div className="flex h-11 items-center justify-between gap-2"><h1 className="truncate font-semibold">Explorateur d&apos;ouvertures</h1><Link href="/ouvertures" className="inline-flex min-h-11 items-center text-sm font-semibold text-muted hover:text-ink">Ouvertures</Link></div>}
      board={<Board fen={pos.fen} orientation={flipped ? 'b' : 'w'} movable="both" onMove={play} lastMove={pos.last} label="Explorateur d'ouvertures" />}
      below={<div className="grid gap-2 lg:hidden"><MoveStrip sans={moves} ply={ply} onNav={nav} /><NavButtons ply={ply} total={moves.length} onNav={nav} /></div>}
      panel={
        <>
          <label className="relative block">
            <span className="sr-only">Chercher une ouverture par son nom</span>
            <MagnifyingGlass size={18} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" aria-hidden />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Najdorf, Londres, B12…" className="h-12 w-full rounded-md border border-rule-strong bg-sheet pr-3 pl-10 outline-none focus:border-ink" />
          </label>

          {results ? (
            <Panel className="overflow-hidden">
              <p className="border-b border-rule px-4 py-2 text-sm text-muted" role="status">{results.length === 0 ? 'Aucune ouverture trouvée. Essaie un autre mot, ou un code comme C50.' : results.length > MAX_RESULTS ? `${results.length} ouvertures, les ${MAX_RESULTS} premières ci-dessous. Précise ta recherche.` : `${results.length} ouverture${results.length > 1 ? 's' : ''}`}</p>
              <ul className="max-h-[52vh] overflow-y-auto">
                {results.slice(0, MAX_RESULTS).map(({ n, line }, i) => (
                  <li key={i} className="border-b border-rule last:border-0">
                    <button type="button" onClick={() => { load(line.split(' ')); setQ(''); }} className="grid w-full grid-cols-[2.75rem_1fr] gap-x-2 px-4 py-2 text-left hover:bg-sheet-2">
                      <span className="text-sm font-bold tabular" style={{ color: 'var(--sec-ouv)' }}>{n.eco}</span>
                      <span className="min-w-0"><span className="block leading-snug font-medium">{n.name}</span><span className="block truncate text-sm text-muted tabular">{number(line.split(' '))}</span></span>
                    </button>
                  </li>
                ))}
              </ul>
            </Panel>
          ) : (
            <>
              {opening ? <OpeningTag opening={opening} /> : <Panel className="p-4 text-[15px] text-muted">Joue un coup, ou cherche une ouverture par son nom. Tu peux jouer pour les deux camps.</Panel>}
              <Panel className="overflow-hidden">
                <h2 className="border-b border-rule px-4 py-2.5 font-semibold">{next.length ? 'Suites connues' : book ? 'Fin des lignes connues' : 'Chargement du livre…'}</h2>
                {next.length ? (
                  <ul className="max-h-[42vh] overflow-y-auto">
                    {next.map((n) => (
                      <li key={n.san} className="border-b border-rule last:border-0">
                        <button type="button" onClick={() => play(n.san)} className="grid min-h-11 w-full grid-cols-[4rem_1fr] items-baseline gap-2 px-4 py-2 text-left hover:bg-sheet-2">
                          <span className="font-bold tabular">{fr(n.san)}</span>
                          <span className="text-[15px] leading-snug text-muted">{n.text}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : book && <p className="px-4 py-3 text-[15px] text-muted">Aucune suite nommée ici. À toi de jouer aux échecs, ou demande à Stockfish.</p>}
              </Panel>
            </>
          )}

          <div className="hidden gap-2 lg:grid"><MoveStrip sans={moves} ply={ply} onNav={nav} /><NavButtons ply={ply} total={moves.length} onNav={nav} /></div>
          <div className="grid grid-cols-2 gap-2">
            <Button onClick={() => load([])} disabled={!moves.length}><ArrowCounterClockwise size={18} />Recommencer</Button>
            <Button onClick={() => setFlipped((f) => !f)}><ArrowsClockwise size={18} />Retourner</Button>
            <Link href={`/jouer?fen=${encodeURIComponent(pos.fen)}`} className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-rule-strong bg-sheet px-3 text-[15px] font-semibold hover:border-ink hover:text-ink"><Robot size={18} />Jouer d&apos;ici</Link>
            <Link href={`/analyse?fen=${encodeURIComponent(pos.fen)}`} className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-rule-strong bg-sheet px-3 text-[15px] font-semibold hover:border-ink hover:text-ink"><MagnifyingGlassPlus size={18} />Analyser</Link>
          </div>
          <p className="text-[13px] text-muted">Noms issus du recueil libre lichess-org/chess-openings, traduits en français.</p>
        </>
      }
    />
  );
}

function number(sans: string[]) {
  return sans.map((s, i) => (i % 2 === 0 ? `${i / 2 + 1}.${fr(s)}` : fr(s))).join(' ');
}
