// Vignette d'échiquier sans interaction : légère, utilisable par dizaines dans une liste.
import { piecesFromFen, squareXY } from './geometry';

export function MiniBoard({ fen, orientation = 'w', className = '' }: { fen: string; orientation?: 'w' | 'b'; className?: string }) {
  return (
    <span className={`board relative block aspect-square w-full overflow-hidden rounded-[4px] ${className}`} aria-hidden>
      {[...piecesFromFen(fen)].map(([sq, p]) => {
        const { x, y } = squareXY(sq, orientation);
        return <img key={sq} src={`/pieces/${p.color}${p.type.toUpperCase()}.svg`} alt="" loading="lazy" draggable={false} className="absolute h-[12.5%] w-[12.5%]" style={{ left: `${x * 12.5}%`, top: `${y * 12.5}%` }} />;
      })}
    </span>
  );
}
