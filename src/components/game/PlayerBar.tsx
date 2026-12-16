'use client';
// Bandeau joueur : avatar, nom, Elo, pièces prises, avantage matériel, pendule.
import { Robot, User } from '@phosphor-icons/react';

const ORDER = ['q', 'r', 'b', 'n', 'p'];

export interface PlayerBarProps {
  name: string;
  elo?: number | null;
  /** Pièces prises par ce joueur (types en minuscules). */
  taken: string[];
  takenColor: 'w' | 'b';
  /** Avantage matériel de ce joueur en points (affiché si > 0). */
  advantage: number;
  clockMs?: number | null;
  clockRunning?: boolean;
  kind: 'human' | 'bot';
  hue?: number;
  initials?: string;
  thinking?: boolean;
  /** Courte phrase du bot, affichée sous son nom sur téléphone. */
  note?: string | null;
  /** Couleur de l'avatar du bot (bande d'Elo). */
  avatarColor?: string;
}

export function formatClock(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  if (ms < 10_000) return (Math.max(0, ms) / 1000).toFixed(1).replace('.', ',');
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function PlayerBar({ name, elo, taken, takenColor, advantage, clockMs, clockRunning, kind, initials, thinking, note, avatarColor }: PlayerBarProps) {
  const sorted = [...taken].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
  return (
    <div className="flex h-12 items-center gap-2.5">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md text-[15px] font-bold text-white" style={{ background: kind === 'bot' ? (avatarColor ?? 'var(--ink-tint)') : 'var(--ink-fill)', color: kind === 'bot' && !avatarColor ? 'var(--ink)' : '#fff' }} aria-hidden>
        {initials ?? (kind === 'bot' ? <Robot size={22} weight="fill" /> : <User size={22} weight="fill" />)}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-1.5">
          <span className="truncate text-[15px] font-semibold">{name}</span>
          {elo != null && <span className="text-sm text-muted tabular">({elo})</span>}
          {thinking && <span className="text-sm text-muted" aria-live="polite">réfléchit…</span>}
        </div>
        <div className="flex h-5 items-center">
          <span className="flex items-center" aria-label={`Pièces prises : ${sorted.length}`}>
            {sorted.map((p, i) => (
              <img key={i} src={`/pieces/${takenColor}${p.toUpperCase()}.svg`} alt="" className={`h-[18px] w-[18px] ${i > 0 && sorted[i - 1] === p ? '-ml-2.5' : ''}`} />
            ))}
          </span>
          {advantage > 0 && <span className="ml-1 text-[13px] font-semibold text-muted tabular">+{advantage}</span>}
          {note && <span className="ml-2 truncate text-[13px] text-muted lg:hidden" aria-live="polite">« {note} »</span>}
        </div>
      </div>
      {clockMs != null && (
        <span className={`rounded-md px-2.5 py-1 text-xl font-bold tabular ${clockRunning ? (clockMs < 20_000 ? 'bg-danger text-white' : 'bg-ink-fill text-on-ink') : 'bg-sheet-2 text-muted'}`} aria-label="Pendule">
          {formatClock(clockMs)}
        </span>
      )}
    </div>
  );
}
