'use client';
// La feuille de partie : lignes numérotées, colonnes Blancs / Noirs, notes du coach dans la marge,
// case du résultat tamponnée en fin de partie. Clic sur un coup = afficher la position.
import { useEffect, useRef } from 'react';
import { fr } from '@/lib/chess';
import { GRADES, type Grade } from '@/lib/review';

export interface ScoresheetProps {
  sans: string[];
  /** Demi-coup affiché (0 = position de départ, n = après le n-ième demi-coup). */
  current: number;
  onSelect: (ply: number) => void;
  grades?: (Grade | null | undefined)[];
  result?: string | null;
  /** La partie commence avec les Noirs au trait (position importée). */
  blackStarts?: boolean;
  firstMoveNumber?: number;
  minRows?: number;
  className?: string;
  /** En-tête de la feuille : joueurs et informations de la partie. */
  players?: { white: string; black: string; meta?: string };
}

export function Scoresheet({ sans, current, onSelect, grades, result, blackStarts = false, firstMoveNumber = 1, minRows = 8, className = '', players }: ScoresheetProps) {
  const box = useRef<HTMLDivElement>(null);
  const offset = blackStarts ? 1 : 0;
  const rows = Math.max(minRows, Math.ceil((sans.length + offset) / 2));

  // Garder le coup courant visible sans faire défiler la page entière.
  useEffect(() => {
    const el = box.current?.querySelector<HTMLElement>('[aria-current="true"]');
    const c = box.current;
    if (!el || !c) return;
    const top = el.offsetTop - c.clientHeight / 2;
    c.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  }, [current]);

  const cell = (ply: number) => {
    // ply = index du demi-coup dans sans (0-based)
    if (ply < 0 || ply >= sans.length) return <span className="block h-9" />;
    const g = grades?.[ply];
    const active = current === ply + 1;
    return (
      <button type="button" onClick={() => onSelect(ply + 1)} aria-current={active ? 'true' : undefined}
        className={`flex h-9 w-full items-center gap-1.5 rounded-[3px] px-2 text-left text-[15px] font-medium tabular transition-colors ${active ? 'bg-ink-fill text-on-ink' : 'hover:bg-ink-tint'}`}>
        <span className="truncate">{fr(sans[ply])}</span>
        {g && GRADES[g] && (
          <span className="ml-auto grid h-[18px] min-w-[18px] place-items-center rounded-full px-1 text-[10px] font-extrabold text-white" style={{ background: GRADES[g].color }} title={GRADES[g].name} aria-label={GRADES[g].name}>
            {GRADES[g].symbol}
          </span>
        )}
      </button>
    );
  };

  return (
    <div className={`flex min-h-0 flex-col overflow-hidden rounded-lg border border-rule bg-sheet ${className}`}>
      {players && (
        <div className="border-b border-rule">
          <div className="grid grid-cols-2 text-[13px]">
            <div className="min-w-0 px-3 py-1.5"><span className="block text-[11px] font-semibold text-muted condensed">Blancs</span><span className="block truncate font-semibold">{players.white}</span></div>
            <div className="min-w-0 border-l border-rule px-3 py-1.5"><span className="block text-[11px] font-semibold text-muted condensed">Noirs</span><span className="block truncate font-semibold">{players.black}</span></div>
          </div>
          {players.meta && <p className="truncate border-t border-rule px-3 py-1 text-[12px] text-muted">{players.meta}</p>}
        </div>
      )}
      <div className="grid grid-cols-[2.6rem_1fr_1fr] border-b border-rule-strong bg-sheet-2 text-[12px] font-semibold text-muted condensed">
        <span className="px-2 py-1.5 text-right">N°</span>
        <span className="border-l border-rule px-2 py-1.5">Blancs</span>
        <span className="border-l border-rule px-2 py-1.5">Noirs</span>
      </div>
      <div ref={box} className="relative min-h-0 flex-1 overflow-y-auto" role="list" aria-label="Feuille de partie">
        {Array.from({ length: rows }, (_, r) => (
          <div key={r} role="listitem" className="grid grid-cols-[2.6rem_1fr_1fr] border-b border-rule last:border-b-0">
            <span className="px-2 py-1 text-right text-[13px] leading-7 text-faint tabular">{firstMoveNumber + r}</span>
            <span className="border-l border-rule px-0.5 py-0.5">{cell(r * 2 - offset)}</span>
            <span className="border-l border-rule px-0.5 py-0.5">{cell(r * 2 + 1 - offset)}</span>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-rule-strong bg-sheet-2 px-3 py-2">
        <span className="text-[12px] font-semibold text-muted condensed">Résultat</span>
        <span className="relative grid h-8 min-w-24 place-items-center rounded-[3px] border border-dashed border-rule-strong px-2">
          {result && result !== '*' ? (
            <span key={result} className="stamp rounded-[3px] border-2 border-ink px-2 text-[15px] font-extrabold tracking-wide text-ink tabular">
              {result === '1/2-1/2' ? '½ - ½' : result.replace('-', ' - ')}
            </span>
          ) : (
            <span className="text-[13px] text-faint">en cours</span>
          )}
        </span>
      </div>
    </div>
  );
}
