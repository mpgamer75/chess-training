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
    // Sur ordinateur : l'échiquier à gauche contre le rail, le panneau prend la place restante (jusqu'à 640 px) ; panneau d'au moins 340 à 480 px, et l'échiquier prend toute la hauteur
    // moins les deux bandeaux joueurs (2 × 48 px) et une marge de 20 px.
    <div
      className="stage grid w-full gap-4 lg:grid-cols-[var(--board-w)_minmax(var(--panel-w),640px)] lg:items-start lg:gap-5 lg:px-5 lg:py-2.5"
      style={{ ['--panel-w' as string]: 'clamp(340px, 27vw, 480px)', ['--board-w' as string]: 'min(calc(100dvh - 116px), calc(100vw - 76px - var(--panel-w) - 60px))' }}
    >
      <div className="mx-auto w-full lg:w-[var(--board-w)]">
        <div className="px-3 lg:px-0">{top}</div>
        <div className={evalBar ? 'grid grid-cols-[14px_1fr] gap-1.5 px-0 sm:grid-cols-[18px_1fr] sm:gap-2' : ''}>
          {evalBar}
          <div className="min-w-0">{board}</div>
        </div>
        <div className="px-3 lg:px-0">{bottom}</div>
        {below && <div className="px-3 pt-2 lg:px-0">{below}</div>}
      </div>
      <aside className="flex min-w-0 flex-col gap-3 px-3 pb-6 *:shrink-0 lg:sticky lg:top-2.5 lg:max-h-[calc(100dvh-20px)] lg:overflow-y-auto lg:px-0 lg:pb-1">{panel}</aside>
    </div>
  );
}
