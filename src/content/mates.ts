import type { MatePattern } from './types';

export const MATES: MatePattern[] = [
 {
  "id": "couloir",
  "name": "Mat du couloir",
  "lvl": 1,
  "desc": "Le roi est enfermé derrière ses propres pions sur la dernière rangée. Une tour ou une dame suffit. C'est le mat le plus fréquent en partie réelle : pensez à faire une « fenêtre » (h3 ou g3) pour votre roi.",
  "fen": "6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1",
  "sol": [
   "Rd8#"
  ]
 },
 {
  "id": "couloir2",
  "name": "Couloir avec déviation",
  "lvl": 2,
  "desc": "Quand la dernière rangée est défendue, on élimine ou on dévie le défenseur. Deux attaquants contre deux défenseurs sur la colonne e : sacrifiez la dame.",
  "fen": "3qr1k1/5ppp/8/8/8/8/4QPPP/4R1K1 w - - 0 1",
  "sol": [
   "Qxe8+",
   "Qxe8",
   "Rxe8#"
  ]
 },
 {
  "id": "etouffe",
  "name": "Mat étouffé (legs de Philidor)",
  "lvl": 2,
  "desc": "Le roi est entouré de ses propres pièces, un cavalier donne le mat. Le sacrifice de dame en g8 force la tour à boucher la dernière case.",
  "fen": "r6k/6pp/7N/8/2Q5/8/8/6K1 w - - 0 1",
  "sol": [
   "Qg8+",
   "Rxg8",
   "Nf7#"
  ]
 },
 {
  "id": "anastasia",
  "name": "Mat d'Anastasia",
  "lvl": 2,
  "desc": "Un cavalier en e7 contrôle g8 et g6, le roi est poussé en h7, une tour (ou dame) mate sur la colonne h. Souvent préparé par un sacrifice de dame en h7.",
  "fen": "5r1k/4Nppp/8/7Q/8/1R6/6PP/6K1 w - - 0 1",
  "sol": [
   "Qxh7+",
   "Kxh7",
   "Rh3#"
  ]
 },
 {
  "id": "arabe",
  "name": "Mat arabe",
  "lvl": 1,
  "desc": "La plus ancienne combinaison connue : la tour mate dans le coin, protégée par le cavalier qui couvre aussi g8.",
  "fen": "7k/R7/5N2/8/8/8/8/6K1 w - - 0 1",
  "sol": [
   "Rh7#"
  ]
 },
 {
  "id": "boden",
  "name": "Mat de Boden",
  "lvl": 3,
  "desc": "Deux fous en croix sur un roi ayant fait le grand roque. Le sacrifice de dame ouvre la diagonale b7.",
  "fen": "2kr4/pp1n1ppp/2n5/8/5B2/2Q5/4BPPP/6K1 w - - 0 1",
  "sol": [
   "Qxc6+",
   "bxc6",
   "Ba6#"
  ]
 },
 {
  "id": "epaulette",
  "name": "Mat de l'épaulette",
  "lvl": 1,
  "desc": "Le roi est coincé entre deux de ses tours, comme des épaulettes. La dame le mate de face.",
  "fen": "3rkr2/8/8/8/8/1Q6/8/6K1 w - - 0 1",
  "sol": [
   "Qe6#"
  ]
 },
 {
  "id": "damiano",
  "name": "Mat de Damiano",
  "lvl": 1,
  "desc": "Un pion en g6 (ou f6) protège la dame qui mate en h7. Motif typique des attaques sur le roque.",
  "fen": "5rk1/5p2/6P1/8/8/8/8/6KQ w - - 0 1",
  "sol": [
   "Qh7#"
  ]
 },
 {
  "id": "opera",
  "name": "Mat de l'Opéra",
  "lvl": 3,
  "desc": "Une tour mate sur la dernière rangée, protégée par un fou à distance. Morphy l'a joué à l'Opéra de Paris en 1858 après un sacrifice de dame.",
  "fen": "GAME:opera:30",
  "sol": [
   "Qb8+",
   "Nxb8",
   "Rd8#"
  ]
 },
 {
  "id": "legalm",
  "name": "Mat de Légal",
  "lvl": 3,
  "desc": "Cavalier, fou et cavalier matent sans dame. Les Blancs ont ignoré le clouage du cavalier f3 et les Noirs viennent de prendre la dame en d1 : le roi noir, resté en e8, n'a plus de défenseurs.",
  "fen": "OPEN:legal:10",
  "sol": [
   "Bxf7+",
   "Ke7",
   "Nd5#"
  ]
 },
 {
  "id": "bergerm",
  "name": "Coup du berger",
  "lvl": 1,
  "desc": "Dame et fou visent f7, seulement défendu par le roi.",
  "fen": "OPEN:berger:6",
  "sol": [
   "Qxf7#"
  ]
 },
 {
  "id": "grec",
  "name": "Sacrifice grec (Fxh7+)",
  "lvl": 2,
  "desc": "Le fou se sacrifie en h7, le cavalier saute en g5 et la dame arrive en h5 : le mat en h7 est imparable. Fonctionne quand les Noirs n'ont plus de cavalier en f6.",
  "fen": "r1bq1rk1/pppn1ppp/4p3/3p4/3P4/3BPN2/PP3PPP/R2QK2R w KQ - 0 1",
  "sol": [
   "Bxh7+",
   "Kxh7",
   "Ng5+",
   "Kg8",
   "Qh5"
  ],
  "seq": true
 },
 {
  "id": "sot",
  "name": "Mat du sot",
  "lvl": 1,
  "desc": "Le mat le plus rapide possible : deux coups. Les Blancs ont affaibli la diagonale e1-h4. Avec les Noirs, trouvez le mat.",
  "fen": "OPEN0:f3 e5 g4",
  "sol": [
   "Qh4#"
  ]
 },
 {
  "id": "dq",
  "name": "Dame + Roi",
  "lvl": 1,
  "desc": "La dame protégée par le roi se colle au roi adverse au bord de l'échiquier.",
  "fen": "7k/8/6K1/8/8/8/Q7/8 w - - 0 1",
  "sol": [
   "Qa8#"
  ]
 },
 {
  "id": "tour",
  "name": "Tour + Roi",
  "lvl": 1,
  "desc": "Le roi blanc enferme le roi noir, la tour donne échec sur la dernière rangée.",
  "fen": "k7/8/1K6/8/8/8/8/7R w - - 0 1",
  "sol": [
   "Rh8#"
  ]
 }
];
