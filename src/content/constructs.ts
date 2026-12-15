import type { ConstructedMate } from './types';

export const CONSTRUCTS: ConstructedMate[] = [
 {
  "id": "c-sot",
  "name": "Mat du sot",
  "open": "Ouverture Barnes (1.f3)",
  "lvl": 1,
  "pre": "f3 e5 g4",
  "sol": [
   "Qh4#"
  ],
  "desc": "Le mat le plus rapide possible. Il arrive quand les pions f et g du roi avancent trop tôt.",
  "notes": {
   "0": "1.f3 ?! affaiblit la diagonale e1-h4 et vole la meilleure case du cavalier g1.",
   "1": "…e5 libère la dame noire : elle regarde déjà h4.",
   "2": "2.g4 ?? ouvre complètement la diagonale. Plus rien ne protège e1."
  },
  "recog": [
   "Les pions f et g devant le roi ont avancé",
   "La diagonale e1-h4 (ou e8-h5) est vide",
   "La dame adverse y arrive en un seul coup"
  ]
 },
 {
  "id": "c-berger",
  "name": "Coup du berger",
  "open": "Partie du fou",
  "lvl": 1,
  "pre": "e4 e5 Bc4 Nc6 Qh5 Nf6",
  "sol": [
   "Qxf7#"
  ],
  "desc": "Dame et fou visent f7, la case que seul le roi défend. À connaître surtout pour ne jamais le subir.",
  "notes": {
   "2": "2.Fc4 vise f7.",
   "4": "3.Dh5 : deuxième attaquant sur f7, et le pion e5 est attaqué aussi.",
   "5": "3…Cf6 ?? attaque la dame mais oublie f7. Il fallait 3…g6 ou 3…De7."
  },
  "recog": [
   "f7 (ou f2) n'est défendu que par le roi",
   "Une dame et un fou visent la même case",
   "La pièce qui prend en f7 est protégée"
  ]
 },
 {
  "id": "c-caro",
  "name": "Mat étouffé dans la Caro-Kann",
  "open": "Défense Caro-Kann",
  "lvl": 2,
  "pre": "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nd7 Qe2 Ngf6",
  "sol": [
   "Nd6#"
  ],
  "desc": "Un piège classique de la Caro-Kann : le pion e7 est cloué par la dame e2, et un cavalier mate un roi entouré de ses propres pièces.",
  "notes": {
   "1": "1…c6 : défense Caro-Kann.",
   "5": "3…dxe4 : les Noirs échangent au centre.",
   "7": "4…Cd7 prépare …Cgf6.",
   "8": "5.De2 ! met la dame en face du roi noir sur la colonne e.",
   "9": "5…Cgf6 ?? naturel, mais le pion e7 est maintenant cloué : il ne peut plus reprendre en d6."
  },
  "recog": [
   "Le roi est entouré de ses propres pièces",
   "Le pion qui garde la case d'échec est cloué",
   "Un cavalier peut sauter sur cette case"
  ]
 },
 {
  "id": "c-blackburne",
  "name": "Piège Blackburne Shilling",
  "open": "Partie italienne, gambit Blackburne Shilling",
  "lvl": 2,
  "pre": "e4 e5 Nf3 Nc6 Bc4 Nd4 Nxe5 Qg5 Nxf7 Qxg2 Rf1 Qxe4+ Be2",
  "sol": [
   "Nf3#"
  ],
  "desc": "Les Noirs offrent un pion, attirent le cavalier en f7, puis matent avec un cavalier contre un roi bloqué par ses pièces.",
  "notes": {
   "5": "3…Cd4 ?! laisse e5 sans défense : c'est l'appât.",
   "6": "4.Cxe5 ? le pion semble gratuit.",
   "7": "4…Dg5 ! attaque le cavalier e5 et le pion g2.",
   "8": "5.Cxf7 ? fourchette sur la dame et la tour, mais…",
   "9": "5…Dxg2 menace la tour h1.",
   "10": "6.Tf1 sauve la tour et enferme le roi.",
   "11": "6…Dxe4+ échec.",
   "12": "7.Fe2 ?? le roi n'a plus aucune case."
  },
  "recog": [
   "Le roi est bloqué par ses pièces (Dd1, Fe2, Tf1, pion d2)",
   "Un cavalier peut donner échec sur une case non contrôlée"
  ]
 },
 {
  "id": "c-kieninger",
  "name": "Piège de Kieninger",
  "open": "Gambit de Budapest",
  "lvl": 2,
  "pre": "d4 Nf6 c4 e5 dxe5 Ng4 Nf3 Nc6 Bf4 Bb4+ Nbd2 Qe7 a3 Ngxe5 axb4",
  "sol": [
   "Nd3#"
  ],
  "desc": "Dans le gambit de Budapest, le cavalier noir mate en d3 parce que le pion e2 est cloué par la dame e7.",
  "notes": {
   "3": "2…e5 : gambit de Budapest.",
   "5": "3…Cg4 attaque e5.",
   "9": "5…Fb4+ développe avec échec.",
   "11": "6…De7 : la dame sur la colonne e, face au roi blanc.",
   "12": "7.a3 attaque le fou.",
   "13": "7…Cgxe5 ! récupère le pion et ignore le fou.",
   "14": "8.axb4 ?? gagne une pièce… et perd la partie."
  },
  "recog": [
   "Le pion e2 est cloué par une dame ou une tour sur la colonne e",
   "Le roi est bloqué par ses pièces (Dd1, Cd2, Ff1)",
   "Le cavalier saute en d3 sans pouvoir être pris"
  ]
 },
 {
  "id": "c-legal",
  "name": "Mat de Légal",
  "open": "Défense Philidor",
  "lvl": 3,
  "pre": "e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6",
  "sol": [
   "Nxe5",
   "Bxd1",
   "Bxf7+",
   "Ke7",
   "Nd5#"
  ],
  "desc": "Le clouage du cavalier sur la dame n'est qu'apparent : les Blancs donnent la dame et matent avec trois pièces mineures.",
  "notes": {
   "3": "2…d6 : défense Philidor.",
   "5": "3…Fg4 cloue le cavalier f3 sur la dame.",
   "7": "4…g6 ? perd un temps. 4…Cc6 défendait e5."
  },
  "recog": [
   "Un clouage sur la dame, pas sur le roi : il n'est pas absolu",
   "Le roi adverse est encore au centre",
   "f7 est faible et le fou c4 le vise"
  ]
 },
 {
  "id": "c-englund",
  "name": "Piège du gambit Englund",
  "open": "Gambit Englund",
  "lvl": 2,
  "pre": "d4 e5 dxe5 Nc6 Nf3 Qe7 Bf4 Qb4+ Bd2 Qxb2 Bc3 Bb4 Qd2",
  "sol": [
   "Bxc3",
   "Qxc3",
   "Qc1#"
  ],
  "desc": "La dame noire ramasse b2, puis le roi blanc, coincé par ses propres pièces, est maté en c1.",
  "notes": {
   "1": "1…e5 : gambit Englund.",
   "5": "3…De7 attaque e5 et prépare …Db4+.",
   "7": "4…Db4+ : échec, et la dame vise aussi b2.",
   "9": "5…Dxb2 attaque le fou et la tour.",
   "12": "7.Dd2 ?? semble tout défendre."
  },
  "recog": [
   "La première rangée est bloquée par les pièces du roi",
   "La dame adverse est déjà à l'intérieur du camp",
   "Éliminer le défenseur de c1 ouvre la case de mat"
  ]
 },
 {
  "id": "c-stafford",
  "name": "Piège du gambit Stafford",
  "open": "Défense russe, gambit Stafford",
  "lvl": 3,
  "pre": "e4 e5 Nf3 Nf6 Nxe5 Nc6 Nxc6 dxc6 d3 Bc5 Bg5",
  "sol": [
   "Nxe4",
   "Bxd8",
   "Bxf2+",
   "Ke2",
   "Bg4#"
  ],
  "desc": "Les Blancs clouent naïvement le cavalier f6. Les Noirs sacrifient la dame et matent avec deux fous.",
  "notes": {
   "3": "2…Cf6 : défense russe.",
   "5": "3…Cc6 : le gambit Stafford, un pion pour l'activité.",
   "9": "5…Fc5 vise f2.",
   "10": "6.Fg5 ?? semble gagner la dame."
  },
  "recog": [
   "Le roi est au centre et f2 est faible",
   "Deux fous visent le roi par des diagonales croisées",
   "La dame est un appât"
  ]
 },
 {
  "id": "c-canne",
  "name": "Piège de la canne à pêche",
  "open": "Partie espagnole",
  "lvl": 3,
  "pre": "e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Ng4 h3 h5 hxg4 hxg4 Ne1",
  "sol": [
   "Qh4",
   "f4",
   "g3",
   "Qh5",
   "Rxh5",
   "d4",
   "Qh1#"
  ],
  "desc": "Le cavalier en g4 est un hameçon. Si les Blancs le prennent, la colonne h s'ouvre et la dame et la tour noires arrivent sur le roi.",
  "notes": {
   "7": "4…Cg4 : l'appât.",
   "8": "5.h3 attaque le cavalier.",
   "9": "5…h5 ! s'il est pris, la colonne h s'ouvre.",
   "10": "6.hxg4 ? mord à l'hameçon.",
   "11": "6…hxg4 : la tour h8 voit maintenant h2.",
   "12": "7.Ce1 ?? le cavalier abandonne la défense de h2."
  },
  "recog": [
   "Une colonne ouverte devant le roi roqué",
   "Une dame et une tour qui peuvent s'y doubler",
   "Le défenseur (cavalier f3) a quitté son poste"
  ]
 },
 {
  "id": "c-boden1853",
  "name": "Mat de Boden (Schulder-Boden, 1853)",
  "open": "Défense Philidor",
  "lvl": 3,
  "pre": "e4 e5 Nf3 d6 c3 f5 Bc4 Nf6 d4 fxe4 dxe5 exf3 exf6 Qxf6 gxf3 Nc6 f4 Bd7 Be3 O-O-O Nd2 Re8 Qf3 Bf5 O-O-O d5 Bxd5",
  "sol": [
   "Qxc3+",
   "bxc3",
   "Ba3#"
  ],
  "desc": "La partie qui a donné son nom au motif : deux fous croisés matent un roi qui a fait le grand roque.",
  "notes": {
   "5": "2…f5 ?! contre-gambit agressif.",
   "19": "10…O-O-O : les deux rois vont à l'aile dame.",
   "24": "13.O-O-O : le roi blanc va en c1, derrière a2, b2 et c3.",
   "25": "13…d5 ! libère les lignes.",
   "26": "14.Fxd5 ? prend le pion. Le fou f5 tient déjà b1 et d3."
  },
  "recog": [
   "Un roi après le grand roque, cases voisines occupées",
   "Deux fous sur des diagonales qui se croisent devant lui",
   "Un sacrifice de dame ouvre la dernière diagonale"
  ]
 },
 {
  "id": "c-bodenscand",
  "name": "Mat de Boden dans la Scandinave",
  "open": "Défense scandinave",
  "lvl": 3,
  "pre": "e4 d5 exd5 Qxd5 Nc3 Qa5 d4 c6 Nf3 Bg4 Bf4 e6 h3 Bxf3 Qxf3 Bb4 Be2 Nd7 a3 O-O-O axb4 Qxa1+ Kd2 Qxh1",
  "sol": [
   "Qxc6+",
   "bxc6",
   "Ba6#"
  ],
  "desc": "Les Noirs ramassent deux tours, mais leur roi, roqué côté dame, tombe sous les deux fous blancs.",
  "notes": {
   "1": "1…d5 : défense scandinave.",
   "13": "7…Fxf3 donne la paire de fous aux Blancs.",
   "19": "10…O-O-O ?? le roi va en c8, sur la route des fous.",
   "20": "11.axb4 !! offre la tour a1.",
   "22": "12.Rd2 ! le roi s'abrite, la dame noire va être hors-jeu.",
   "23": "12…Dxh1 : deux tours de plus pour les Noirs, mais…"
  },
  "recog": [
   "Grand roque, roi en c8",
   "Le fou f4 contrôle déjà b8 et c7",
   "Un sacrifice en c6 ouvre la diagonale a6-c8"
  ]
 },
 {
  "id": "c-opera",
  "name": "Mat de l'Opéra (Morphy, 1858)",
  "open": "Défense Philidor",
  "lvl": 3,
  "game": "opera",
  "cut": 30,
  "sol": [
   "Qb8+",
   "Nxb8",
   "Rd8#"
  ],
  "desc": "Morphy développe tout, ouvre les lignes, puis mate avec une tour protégée par un fou à distance.",
  "recog": [
   "Le roi adverse est resté au centre",
   "La dernière rangée n'est plus défendue",
   "Une tour protégée par un fou à longue distance"
  ]
 },
 {
  "id": "c-reti",
  "name": "Double échec (Réti-Tartakower, 1910)",
  "open": "Défense Caro-Kann",
  "lvl": 3,
  "game": "reti",
  "cut": 16,
  "sol": [
   "Qd8+",
   "Kxd8",
   "Bg5+",
   "Kc7",
   "Bd8#"
  ],
  "desc": "Un sacrifice de dame attire le roi en d8, puis un double échec (fou et tour) le pourchasse jusqu'au mat.",
  "recog": [
   "Une tour sur une colonne ouverte face au roi",
   "Un fou qui peut bouger en donnant un échec à la découverte",
   "Le double échec interdit de prendre ou d'interposer"
  ]
 },
 {
  "id": "c-immortelle",
  "name": "Finale de l'Immortelle (1851)",
  "open": "Gambit du roi",
  "lvl": 3,
  "game": "immortelle",
  "cut": 40,
  "sol": [
   "Nxg7+",
   "Kd8",
   "Qf6+",
   "Nxf6",
   "Be7#"
  ],
  "desc": "Anderssen a déjà donné ses deux tours. Il donne aussi la dame et mate avec ses trois pièces mineures.",
  "recog": [
   "Les pièces mineures entourent le roi adverse",
   "Les pièces adverses sont loin, hors-jeu",
   "On compte les attaquants près du roi, pas le matériel total"
  ]
 },
 {
  "id": "c-verte",
  "name": "Finale de la Toujours Verte (1852)",
  "open": "Gambit Evans",
  "lvl": 3,
  "game": "toujoursvert",
  "cut": 38,
  "sol": [
   "Rxe7+",
   "Nxe7",
   "Qxd7+",
   "Kxd7",
   "Bf5+",
   "Ke8",
   "Bd7+",
   "Kf8",
   "Bxe7#"
  ],
  "desc": "Une des combinaisons les plus célèbres : sacrifice de tour, de dame, puis double échec et mat avec les fous.",
  "recog": [
   "La colonne e et la colonne d sont ouvertes",
   "Un fou peut découvrir l'échec d'une tour",
   "Le roi n'a pas pu roquer"
  ]
 },
 {
  "id": "c-lasker",
  "name": "La chasse au roi (Lasker-Thomas, 1912)",
  "open": "Défense hollandaise",
  "lvl": 3,
  "game": "lasker",
  "cut": 20,
  "sol": [
   "Qxh7+",
   "Kxh7",
   "Nxf6+",
   "Kh6",
   "Neg4+",
   "Kg5",
   "h4+",
   "Kf4",
   "g3+",
   "Kf3",
   "Be2+",
   "Kg2",
   "Rh2+",
   "Kg1",
   "Kd2#"
  ],
  "desc": "Un sacrifice de dame en h7, puis le roi noir est poussé de g8 jusqu'à g1. Le mat est donné par un coup du roi blanc.",
  "recog": [
   "Le fou d3 vise h7, le cavalier e4 peut sauter en f6",
   "Plus de cavalier noir en f6 pour défendre h7",
   "Chaque échec ramène le roi un peu plus loin de son camp"
  ]
 }
];
