'use client';
// Tuile de bot : monogramme dans la couleur de sa bande d'Elo, Elo en grand, lumière qui suit le pointeur.
import SpotlightCard from '@/components/reactbits/SpotlightCard';
import { useResolvedTheme } from '@/lib/client/settings';
import { eloBand } from '@/components/ui/sections';
import type { Bot } from '@/lib/bots';
import type { BotRow } from '@/lib/stats';

export function BotTile({ bot, selected, onSelect, record }: { bot: Bot; record?: BotRow | null; selected: boolean; onSelect: () => void }) {
  const theme = useResolvedTheme();
  const band = eloBand(bot.elo);
  return (
    <SpotlightCard
      theme={theme}
      spotlightColor={band.color}
      intensity={0.22}
      spotlightSize={200}
      className={`rounded-xl transition-transform duration-150 active:scale-[0.98] ${selected ? 'ring-2 ring-offset-2 ring-offset-[var(--paper)]' : ''}`}
      style={{ ['--spotlight-card-surface' as string]: selected ? 'var(--sheet)' : 'var(--sheet)', ['--spotlight-card-border' as string]: 'var(--rule)', ['--spotlight-card-shadow' as string]: 'none', ['--tw-ring-color' as string]: band.color }}
    >
      <button type="button" role="radio" aria-checked={selected} onClick={onSelect} className="flex w-full items-center gap-3 rounded-xl p-3 text-left">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-lg text-lg font-extrabold text-white" style={{ background: band.color }} aria-hidden>
          {bot.initials}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{bot.name}</span>
          <span className="block truncate text-[12px] font-semibold condensed" style={{ color: band.ink }}>{band.label}{record && <span className="font-medium text-muted tabular"> · {record.win} V · {record.draw} N · {record.loss} D</span>}</span>
        </span>
        <span className="text-[22px] leading-none font-bold tabular">{bot.elo}</span>
      </button>
    </SpotlightCard>
  );
}
