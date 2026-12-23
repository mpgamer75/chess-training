'use client';
// Champ commun d'import : coller ou choisir un fichier, PGN ou FEN.
import { useRef, useState } from 'react';
import Link from 'next/link';
import { FileArrowUp } from '@phosphor-icons/react';
import { parseGames } from '@/lib/importGames';
import type { NewGame } from '@/lib/client/store';
import { Button, Segmented } from '@/components/ui/controls';

const MAX_FILE = 2_000_000;

export function ImportForm({ submitLabel, icon, defaultColor = 'none', onGames, onCancel }: {
  submitLabel: string;
  icon: React.ReactNode;
  defaultColor?: 'w' | 'b' | 'none';
  onGames: (games: NewGame[], skipped: number) => Promise<void> | void;
  onCancel?: () => void;
}) {
  const [text, setText] = useState('');
  const [color, setColor] = useState<'w' | 'b' | 'none'>(defaultColor);
  const [error, setError] = useState<string | null>(null);
  const [position, setPosition] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setPosition(null);
    const r = parseGames(text, color === 'none' ? null : color);
    if (r.kind === 'error') return setError(r.error);
    if (r.kind === 'position') return setPosition(r.fen);
    setBusy(true);
    try {
      await onGames(r.games, r.skipped);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const pick = async (f: File | undefined) => {
    if (!f) return;
    setError(null);
    setPosition(null);
    if (f.size > MAX_FILE) return setError('Ce fichier dépasse 2 Mo. Exporte moins de parties à la fois.');
    try {
      setText(await f.text());
    } catch {
      setError('Ce fichier est illisible. Choisis un fichier .pgn, .fen ou .txt.');
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-3">
      <label className="grid gap-1.5 font-medium">
        PGN ou FEN de la partie
        <textarea value={text} onChange={(e) => { setText(e.target.value); setPosition(null); setError(null); }} rows={8} spellCheck={false} placeholder={'[White "…"]\n[Black "…"]\n\n1. e4 e5 2. Nf3 …'} aria-describedby="import-help"
          className="rounded-md border border-rule-strong bg-paper p-3 font-mono text-sm leading-relaxed font-normal outline-none focus:border-ink" />
      </label>
      <div id="import-help" className="text-sm text-muted">
        <p>Sur chess.com : partie terminée, bouton Partager, onglet PGN, copier.</p>
        <p>En FEN : une position suivie des coups, ou une FEN par ligne après chaque coup.</p>
      </div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid gap-1.5">
          <span className="text-sm font-semibold text-muted">Je jouais</span>
          <Segmented label="Je jouais" value={color} onChange={setColor} options={[{ value: 'w', label: 'Blancs' }, { value: 'b', label: 'Noirs' }, { value: 'none', label: 'Aucun' }]} />
        </div>
        <div className="flex flex-wrap gap-2">
          {onCancel && <Button variant="ghost" onClick={onCancel}>Annuler</Button>}
          <input ref={file} type="file" accept=".pgn,.fen,.txt,text/plain,application/x-chess-pgn" className="hidden" onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ''; }} />
          <Button onClick={() => file.current?.click()}><FileArrowUp size={18} />Choisir un fichier</Button>
          <Button variant="primary" type="submit" disabled={busy}>{icon}{busy ? 'Import…' : submitLabel}</Button>
        </div>
      </div>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      {position && (
        <div role="alert" className="rounded-md bg-ink-tint p-3 text-[15px]">
          <p><span className="font-semibold">Cette FEN décrit une seule position.</span> La précision note des coups : ajoute-les après la FEN, ou joue-les sur l&apos;échiquier d&apos;analyse, puis lance le calcul depuis là.</p>
          <Link href={`/analyse?fen=${encodeURIComponent(position)}`} className="mt-1 inline-flex min-h-11 items-center font-semibold text-ink underline underline-offset-2">Ouvrir la position dans l&apos;analyse</Link>
        </div>
      )}
    </form>
  );
}
