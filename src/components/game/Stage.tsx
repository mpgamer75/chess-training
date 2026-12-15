'use client';
// Mise en page d'un écran de jeu : échiquier aussi grand que l'écran le permet, bandeaux joueurs,
// barre d'évaluation facultative, panneau latéral (en dessous sur téléphone).
export function Stage({ top, board, bottom, evalBar, panel, below }: {
  top?: React.ReactNode;
  board: React.ReactNode;
  bottom?: React.ReactNode;
  evalBar?: React.ReactNode;
  panel: React.ReactNode;
  /** Contenu sous l'échiquier, au-dessus du panneau sur téléphone (commandes). */
  below?: React.ReactNode;
}) {
  return (
    <div className="mx-auto grid w-full max-w-[1400px] gap-4 lg:grid-cols-[minmax(0,auto)_minmax(340px,400px)] lg:items-start lg:justify-center lg:gap-6 lg:px-6 lg:py-4">
      <div className="mx-auto w-full lg:w-[var(--board-w)]" style={{ ['--board-w' as string]: 'min(calc(100dvh - 156px), calc(100vw - 88px - 400px - 96px))' }}>
        <div className="px-3 lg:px-0">{top}</div>
        <div className={evalBar ? 'grid grid-cols-[14px_1fr] gap-1.5 px-0 sm:grid-cols-[18px_1fr] sm:gap-2' : ''}>
          {evalBar}
          <div className="min-w-0">{board}</div>
        </div>
        <div className="px-3 lg:px-0">{bottom}</div>
        {below && <div className="px-3 pt-2 lg:px-0">{below}</div>}
      </div>
      <aside className="flex min-w-0 flex-col gap-3 px-3 pb-6 *:shrink-0 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-32px)] lg:overflow-y-auto lg:px-0 lg:pb-1">{panel}</aside>
    </div>
  );
}
