// Décrit un coup en une phrase (chemin vers le mat, démonstrations).
import { Chess, type Move } from 'chess.js';
import { PIECE_NAME, tryMove } from './chess';

const ART: Record<string, string> = { p: 'le pion', n: 'le cavalier', b: 'le fou', r: 'la tour', q: 'la dame', k: 'le roi' };
const FEM = new Set(['q', 'r']);

function subject(m: Move) {
  const col = m.color === 'w' ? (FEM.has(m.piece) ? 'blanche' : 'blanc') : FEM.has(m.piece) ? 'noire' : 'noir';
  const n = ART[m.piece];
  return n[0].toUpperCase() + n.slice(1) + ' ' + col;
}

/** `attacking` : le camp qui joue est celui qui mate (ou qui joue le meilleur plan). */
export function describeMove(beforeFen: string, m: Move, attacking: boolean): string {
  const after = new Chess(beforeFen);
  tryMove(after, m.san);
  let t: string;
  if (m.isKingsideCastle()) t = `Le roi ${m.color === 'w' ? 'blanc' : 'noir'} roque côté roi`;
  else if (m.isQueensideCastle()) t = `Le roi ${m.color === 'w' ? 'blanc' : 'noir'} roque côté dame`;
  else if (m.captured) t = `${subject(m)} prend ${ART[m.captured]} en ${m.to}`;
  else t = `${subject(m)} va en ${m.to}`;
  if (m.promotion) t += ` et devient ${PIECE_NAME[m.promotion] === 'dame' ? 'une dame' : 'un ' + PIECE_NAME[m.promotion]}`;
  if (attacking && !m.captured && m.piece !== 'k' && m.piece !== 'p' && after.moves({ verbose: true }).some((x) => x.to === m.to && x.captured)) t += FEM.has(m.piece) ? ' : elle se sacrifie' : ' : il se sacrifie';
  if (after.isCheckmate()) return t + '. Échec et mat : le roi n\'a plus aucune case et rien ne peut s\'interposer.';
  if (after.inCheck()) {
    const n = after.moves().length;
    t += `, échec !${n === 1 ? ' Une seule réponse possible.' : ''}`;
  } else t += '.';
  if (!attacking) t += new Chess(beforeFen).moves().length === 1 ? " C'était le seul coup légal." : ' C\'est la meilleure défense.';
  else if (!m.captured && !after.inCheck()) t += ' Coup calme : il prépare la suite.';
  return t;
}
