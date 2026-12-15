import type { FamousGame } from './types';

export const GAMES: FamousGame[] = [
 {
  "id": "opera",
  "name": "La partie de l'Opéra",
  "w": "Paul Morphy",
  "b": "Duc de Brunswick et comte Isouard",
  "ev": "Paris, Opéra, 1858",
  "res": "1-0",
  "moves": "e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3 Qe7 Nc3 c6 Bg5 b5 Nxb5 cxb5 Bxb5+ Nbd7 O-O-O Rd8 Rxd7 Rxd7 Rd1 Qe6 Bxd7+ Nxd7 Qb8+ Nxb8 Rd8#",
  "sum": "La partie modèle du développement : Morphy sort toutes ses pièces avec gain de temps pendant que ses adversaires perdent des coups. Ensuite tout s'enchaîne.",
  "notes": {
   "5": "…Fg4 ?! cloue le cavalier, mais les Noirs vont donner la paire de fous.",
   "12": "Db3 : double attaque sur b7 et f7. La dame noire doit défendre.",
   "18": "Cxb5 ! Morphy sacrifie pour ouvrir les lignes vers le roi resté au centre.",
   "22": "Grand roque : la tour entre en jeu sur la colonne d avec le cavalier d7 cloué.",
   "24": "Txd7 ! Élimine un défenseur.",
   "30": "Db8+ !! Sacrifice de dame pour dévier le cavalier d7…",
   "32": "Td8# : le mat de l'Opéra."
  }
 },
 {
  "id": "immortelle",
  "name": "L'Immortelle",
  "w": "Adolf Anderssen",
  "b": "Lionel Kieseritzky",
  "ev": "Londres, 1851",
  "res": "1-0",
  "moves": "e4 e5 f4 exf4 Bc4 Qh4+ Kf1 b5 Bxb5 Nf6 Nf3 Qh6 d3 Nh5 Nh4 Qg5 Nf5 c6 g4 Nf6 Rg1 cxb5 h4 Qg6 h5 Qg5 Qf3 Ng8 Bxf4 Qf6 Nc3 Bc5 Nd5 Qxb2 Bd6 Bxg1 e5 Qxa1+ Ke2 Na6 Nxg7+ Kd8 Qf6+ Nxf6 Be7#",
  "sum": "Anderssen sacrifie un fou, deux tours et la dame, puis mate avec ses trois pièces mineures restantes. Le symbole de l'école romantique.",
  "notes": {
   "2": "Gambit du roi.",
   "20": "Tg1 : la tour est offerte.",
   "34": "Fd6 !! offre la deuxième tour.",
   "36": "e5 : coupe la dame noire de la défense.",
   "42": "Df6+ !! la dame aussi.",
   "44": "Fe7# : trois pièces mineures contre une armée."
  }
 },
 {
  "id": "toujoursvert",
  "name": "La Toujours Verte",
  "w": "Adolf Anderssen",
  "b": "Jean Dufresne",
  "ev": "Berlin, 1852",
  "res": "1-0",
  "moves": "e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5 d4 exd4 O-O d3 Qb3 Qf6 e5 Qg6 Re1 Nge7 Ba3 b5 Qxb5 Rb8 Qa4 Bb6 Nbd2 Bb7 Ne4 Qf5 Bxd3 Qh5 Nf6+ gxf6 exf6 Rg8 Rad1 Qxf3 Rxe7+ Nxe7 Qxd7+ Kxd7 Bf5+ Ke8 Bd7+ Kf8 Bxe7#",
  "sum": "Gambit Evans, roi noir au centre, et une combinaison finale célèbre : double échec puis mat avec les fous.",
  "notes": {
   "6": "Gambit Evans.",
   "32": "Cf6+ ! ouvre la colonne e.",
   "38": "Txe7+ !",
   "40": "Dxd7+ !! sacrifice de dame.",
   "42": "Ff5+ : double échec (fou et tour d1).",
   "46": "Fxe7#."
  }
 },
 {
  "id": "reti",
  "name": "Réti contre Tartakower",
  "w": "Richard Réti",
  "b": "Savielly Tartakower",
  "ev": "Vienne, 1910",
  "res": "1-0",
  "moves": "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6 Qd3 e5 dxe5 Qa5+ Bd2 Qxe5 O-O-O Nxe4 Qd8+ Kxd8 Bg5+ Kc7 Bd8#",
  "sum": "Une Caro-Kann qui tourne court : un sacrifice de dame et un double échec en 11 coups.",
  "notes": {
   "14": "Grand roque : la tour vise la colonne d.",
   "15": "…Cxe4 ?? prend la pièce…",
   "16": "Dd8+ !! la dame se sacrifie.",
   "18": "Fg5+ : double échec.",
   "20": "Fd8# : le fou mate, protégé par la tour."
  }
 },
 {
  "id": "lasker",
  "name": "La chasse au roi",
  "w": "Edward Lasker",
  "b": "George Alan Thomas",
  "ev": "Londres, 1912",
  "res": "1-0",
  "moves": "d4 e6 Nf3 f5 Nc3 Nf6 Bg5 Be7 Bxf6 Bxf6 e4 fxe4 Nxe4 b6 Ne5 O-O Bd3 Bb7 Qh5 Qe7 Qxh7+ Kxh7 Nxf6+ Kh6 Neg4+ Kg5 h4+ Kf4 g3+ Kf3 Be2+ Kg2 Rh2+ Kg1 Kd2#",
  "sum": "Sacrifice de dame sur h7, puis le roi noir est traqué de g8 jusqu'à g1. Le mat final est donné… par le roi blanc qui découvre l'échec.",
  "notes": {
   "20": "Dxh7+ !! le sacrifice.",
   "22": "Cxf6+ : double échec.",
   "26": "h4+ : la chasse continue.",
   "34": "Rd2# : un coup de roi qui découvre le mat."
  }
 },
 {
  "id": "siecle",
  "name": "La partie du siècle",
  "w": "Donald Byrne",
  "b": "Bobby Fischer (13 ans)",
  "ev": "New York, 1956",
  "res": "0-1",
  "moves": "Nf3 Nf6 c4 g6 Nc3 Bg7 d4 O-O Bf4 d5 Qb3 dxc4 Qxc4 c6 e4 Nbd7 Rd1 Nb6 Qc5 Bg4 Bg5 Na4 Qa3 Nxc3 bxc3 Nxe4 Bxe7 Qb6 Bc4 Nxc3 Bc5 Rfe8+ Kf1 Be6 Bxb6 Bxc4+ Kg1 Ne2+ Kf1 Nxd4+ Kg1 Ne2+ Kf1 Nc3+ Kg1 axb6 Qb4 Ra4 Qxb6 Nxd1 h3 Rxa2 Kh2 Nxf2 Re1 Rxe1 Qd8+ Bf8 Nxe1 Bd5 Nf3 Ne4 Qb8 b5 h4 h5 Ne5 Kg7 Kg1 Bc5+ Kf1 Ng3+ Ke1 Bb4+ Kd1 Bb3+ Kc1 Ne2+ Kb1 Nc3+ Kc1 Rc2#",
  "sum": "Fischer, 13 ans, sacrifie sa dame au 17e coup contre une avalanche de pièces mineures. Ses fous et son cavalier finissent par mater.",
  "notes": {
   "21": "…Ca4 !! un coup d'une profondeur incroyable.",
   "33": "…Fe6 !! la dame est offerte.",
   "34": "Fxb6 : Byrne prend la dame…",
   "35": "…Fxc4+ : moulin à vent du cavalier qui ramasse tout.",
   "81": "Tc2# : mat avec fous, cavalier et tour."
  }
 }
];
