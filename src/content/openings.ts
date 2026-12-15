import type { Opening } from './types';

export const OPENING_CATEGORIES = [["all","Toutes"],["e4e5","1.e4 e5"],["semi","Contre 1.e4"],["d4","1.d4 et autres"],["gambit","Gambits"],["piege","Pièges"]] as const;

export const OPENINGS: Opening[] = [
 {
  "id": "italienne",
  "name": "Partie italienne (Giuoco Piano)",
  "eco": "C50-C54",
  "cat": "e4e5",
  "side": "w",
  "moves": "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4 Bb4+ Bd2 Bxd2+ Nbxd2 d5",
  "idea": "Le fou c4 vise f7, la case la plus faible du camp noir (protégée seulement par le roi). Les Blancs préparent c3 puis d4 pour bâtir un grand centre de pions.",
  "plans": [
   "Blancs : c3 + d4 pour un centre fort, roque rapide, Te1.",
   "Noirs : contre-attaquer le centre avec …d5, échanger les pièces actives."
  ],
  "notes": {
   "2": "Le cavalier développe une pièce ET attaque e5.",
   "4": "Le fou vise f7. C'est l'idée qui donne son nom à l'ouverture.",
   "6": "c3 prépare d4 : on veut deux pions au centre.",
   "8": "La poussée thématique. Les Blancs ouvrent le jeu.",
   "11": "Échec du fou : on interpose le fou d2 pour l'échanger.",
   "15": "…d5 ! Les Noirs frappent le centre au bon moment : position équilibrée."
  }
 },
 {
  "id": "espagnole",
  "name": "Partie espagnole (Ruy López, Morphy)",
  "eco": "C78-C99",
  "cat": "e4e5",
  "side": "w",
  "moves": "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3",
  "idea": "Le fou b5 attaque le cavalier qui défend e5. Ce n'est pas une menace immédiate, c'est une pression durable : l'ouverture préférée des champions du monde depuis 150 ans.",
  "plans": [
   "Blancs : c3, d4, manœuvre Cbd2-f1-g3, attaque lente au roi.",
   "Noirs : …b5 pour chasser le fou, jeu à l'aile dame avec …Ca5 et …c5."
  ],
  "notes": {
   "4": "Bb5 : le cavalier c6 est le seul défenseur de e5.",
   "5": "…a6 pose la question au fou (défense Morphy).",
   "8": "Roque rapide : e4 n'est pas vraiment en prise, Txe1 viendra.",
   "12": "Le fou se retire sur b3 : il vise toujours f7 sur la diagonale.",
   "16": "h3 empêche …Fg4 qui clouerait le cavalier f3. Position classique."
  }
 },
 {
  "id": "berlinoise",
  "name": "Défense berlinoise",
  "eco": "C67",
  "cat": "e4e5",
  "side": "b",
  "moves": "e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4 d4 Nd6 Bxc6 dxc6 dxe5 Nf5 Qxd8+ Kxd8",
  "idea": "Le « mur de Berlin » : les Noirs acceptent un roi au centre et des dames échangées tôt, mais obtiennent la paire de fous et une position quasi imprenable. Kramnik l'a utilisée pour battre Kasparov en 2000.",
  "plans": [
   "Noirs : bloquer, …h6, …Re8, activer la paire de fous en finale.",
   "Blancs : exploiter la majorité de pions à l'aile roi."
  ],
  "notes": {
   "5": "…Cf6 contre-attaque e4 au lieu de défendre.",
   "7": "Les Noirs prennent le pion : il sera rendu mais le jeu se simplifie.",
   "14": "Échange des dames : on entre directement en finale.",
   "15": "Le roi noir ne peut plus roquer, mais sans dames ce n'est pas grave."
  }
 },
 {
  "id": "ecossaise",
  "name": "Partie écossaise",
  "eco": "C45",
  "cat": "e4e5",
  "side": "w",
  "moves": "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 Be3 Qf6 c3 Nge7",
  "idea": "Les Blancs ouvrent le centre dès le 3e coup. Jeu de pièces rapide, moins de théorie que l'espagnole.",
  "plans": [
   "Blancs : développement rapide, Fc4, O-O, pression sur la colonne d.",
   "Noirs : attaquer le cavalier d4 avec …Fc5 et …Df6."
  ],
  "notes": {
   "4": "d4 tout de suite : on ouvre le centre.",
   "6": "Le cavalier est bien centralisé mais devient une cible.",
   "9": "…Df6 attaque d4 deux fois.",
   "10": "c3 renforce le cavalier d4."
  }
 },
 {
  "id": "deuxcav",
  "name": "Deux cavaliers : attaque Fried Liver",
  "eco": "C57",
  "cat": "gambit",
  "side": "w",
  "moves": "e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5 Nxf7 Kxf7 Qf3+ Ke6 Nc3",
  "idea": "Sacrifice de cavalier sur f7 pour sortir le roi noir au centre. Terrifiant à faible niveau ; les Noirs évitent tout cela avec 5…Ca5.",
  "plans": [
   "Blancs : clouer le cavalier d5, amener Cc3, d4, Te1 : le roi noir est pris dans un filet.",
   "Noirs : 5…Ca5 ! au lieu de 5…Cxd5 refuse le piège."
  ],
  "notes": {
   "6": "Cg5 : double attaque sur f7 (cavalier + fou).",
   "9": "…Cxd5 ? est naturel mais permet le sacrifice. Mieux : …Ca5.",
   "10": "Le sacrifice ! Le cavalier prend f7.",
   "12": "Échec : la dame attaque aussi le cavalier d5 cloué.",
   "14": "Cc3 : troisième attaquant sur d5. Le roi noir souffre."
  }
 },
 {
  "id": "evans",
  "name": "Gambit Evans",
  "eco": "C51-C52",
  "cat": "gambit",
  "side": "w",
  "moves": "e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5 d4 exd4 O-O",
  "idea": "Un pion b donné pour gagner deux temps : c3 et d4 arrivent avec gain de tempo sur le fou. Le gambit favori de Morphy et d'Anderssen.",
  "plans": [
   "Blancs : centre c3-d4, Db3 sur f7, Fa3 pour empêcher le roque noir.",
   "Noirs : rendre le pion au bon moment avec …d6 ou …d5."
  ],
  "notes": {
   "6": "b4 ! On offre un pion pour dévier le fou.",
   "8": "c3 avec tempo : le fou doit bouger encore.",
   "10": "d4 : le centre s'ouvre, les Blancs ont trois pièces actives.",
   "12": "Roque, et attaque. Le pion de moins est largement compensé."
  }
 },
 {
  "id": "roi",
  "name": "Gambit du roi",
  "eco": "C30-C39",
  "cat": "gambit",
  "side": "w",
  "moves": "e4 e5 f4 exf4 Nf3 g5 h4 g4 Ne5",
  "idea": "Le gambit romantique par excellence : on sacrifie le pion f pour ouvrir la colonne f et dominer le centre avec d4. Dangereux pour les deux camps.",
  "plans": [
   "Blancs : d4, Fxf4, attaque sur la colonne f ouverte.",
   "Noirs : garder le pion avec …g5 ou le rendre avec …d5."
  ],
  "notes": {
   "2": "f4 : on attaque e5 et on veut ouvrir la colonne f.",
   "5": "…g5 défend le pion f4.",
   "6": "h4 frappe immédiatement la chaîne de pions.",
   "8": "Gambit Kieseritzky : le cavalier saute au centre."
  }
 },
 {
  "id": "danois",
  "name": "Gambit danois",
  "eco": "C21",
  "cat": "gambit",
  "side": "w",
  "moves": "e4 e5 d4 exd4 c3 dxc3 Bc4 cxb2 Bxb2",
  "idea": "Deux pions offerts pour deux fous braqués sur le roque noir. Idéal pour apprendre l'attaque.",
  "plans": [
   "Blancs : Fc4 + Fb2 visent f7 et g7, Dd5 ou Db3 suivent.",
   "Noirs : rendre du matériel avec …d5 pour se libérer."
  ],
  "notes": {
   "4": "c3 : on offre un deuxième pion.",
   "6": "Fc4 : le développement d'abord, le pion b2 ensuite.",
   "8": "Les deux fous balaient l'échiquier. Deux pions de moins, mais quelle activité !"
  }
 },
 {
  "id": "vienne",
  "name": "Gambit de Vienne",
  "eco": "C29",
  "cat": "gambit",
  "side": "w",
  "moves": "e4 e5 Nc3 Nf6 f4 d5 fxe5 Nxe4 Nf3 Be7",
  "idea": "Un gambit du roi « préparé » : le cavalier c3 développe d'abord, puis f4 arrive.",
  "plans": [
   "Blancs : d3 pour chasser le cavalier e4, puis attaque sur la colonne f.",
   "Noirs : …d5 au centre, cavalier actif en e4."
  ],
  "notes": {
   "2": "Cc3 : protège e4 et prépare f4.",
   "4": "f4 : le gambit.",
   "5": "…d5 ! la meilleure réaction : frapper au centre."
  }
 },
 {
  "id": "sicnajdorf",
  "name": "Sicilienne Najdorf",
  "eco": "B90-B99",
  "cat": "semi",
  "side": "b",
  "moves": "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3 Be6",
  "idea": "La défense la plus ambitieuse contre 1.e4 : le jeu devient asymétrique. Le coup …a6 contrôle b5 et prépare …e5 ou …b5. L'arme de Fischer et Kasparov.",
  "plans": [
   "Noirs : …e5, …Fe6, jeu à l'aile dame et sur la colonne c.",
   "Blancs : f3, Dd2, grand roque et attaque g4-g5."
  ],
  "notes": {
   "1": "…c5 : on contrôle d4 sans copier les Blancs.",
   "5": "Échange : les Noirs gagnent un pion central contre un pion latéral.",
   "9": "…a6, le coup Najdorf : empêche Cb5 et Fb5.",
   "11": "…e5 chasse le cavalier du centre.",
   "13": "Les Noirs contrôlent d5, la case-clé de la position."
  }
 },
 {
  "id": "sicdragon",
  "name": "Sicilienne Dragon",
  "eco": "B70-B79",
  "cat": "semi",
  "side": "b",
  "moves": "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 f3 O-O Qd2 Nc6",
  "idea": "Le fou en fianchetto g7 crache le feu sur la grande diagonale. Course aux attaques : roques opposés, le premier qui mate gagne.",
  "plans": [
   "Noirs : …Tc8, …Ce5-c4, sacrifice de qualité sur c3.",
   "Blancs (attaque yougoslave) : O-O-O, h4-h5, échanger le fou g7 par Fh6."
  ],
  "notes": {
   "9": "…g6 : la structure du dragon.",
   "11": "Le fou g7 vise c3, b2 et même a1.",
   "14": "Attaque yougoslave : Dd2 prépare Fh6 et le grand roque."
  }
 },
 {
  "id": "morra",
  "name": "Gambit Smith-Morra",
  "eco": "B21",
  "cat": "gambit",
  "side": "w",
  "moves": "e4 c5 d4 cxd4 c3 dxc3 Nxc3 Nc6 Nf3 d6 Bc4 e6 O-O",
  "idea": "Contre la sicilienne, les Blancs donnent un pion pour une avance de développement énorme et des colonnes c et d ouvertes.",
  "plans": [
   "Blancs : De2, Td1, Fc4, pression sur d6 et f7.",
   "Noirs : se développer calmement et rendre le pion si nécessaire."
  ],
  "notes": {
   "4": "c3 : le gambit.",
   "6": "Le cavalier reprend : avance de développement.",
   "10": "Fc4 vise f7 et e6."
  }
 },
 {
  "id": "francaise",
  "name": "Défense française (Avance)",
  "eco": "C02",
  "cat": "semi",
  "side": "b",
  "moves": "e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6",
  "idea": "Solide et combative : les Noirs attaquent la chaîne de pions blancs à sa base (d4) avec …c5, …Cc6 et …Db6.",
  "plans": [
   "Noirs : pression maximale sur d4, …f6 plus tard pour casser e5.",
   "Blancs : garder d4, attaquer à l'aile roi grâce à l'espace."
  ],
  "notes": {
   "1": "…e6 prépare …d5.",
   "4": "e5 : les Blancs gagnent de l'espace.",
   "5": "…c5 ! attaque la base de la chaîne.",
   "9": "…Db6 : trois pièces attaquent d4."
  }
 },
 {
  "id": "carokann",
  "name": "Caro-Kann classique",
  "eco": "B18-B19",
  "cat": "semi",
  "side": "b",
  "moves": "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6 Nf3 Nd7",
  "idea": "Comme la française, mais le fou c8 sort avant …e6. Position très solide, structure sans faiblesse.",
  "plans": [
   "Noirs : …Cgf6, …e6, …Fd6, petit roque ou grand roque.",
   "Blancs : h4-h5 pour gagner de l'espace, grand roque."
  ],
  "notes": {
   "1": "…c6 prépare …d5 sans enfermer le fou c8.",
   "7": "…Ff5 : le fou sort avant …e6.",
   "10": "h4 menace h5 pour piéger le fou."
  }
 },
 {
  "id": "scandinave",
  "name": "Défense scandinave",
  "eco": "B01",
  "cat": "semi",
  "side": "b",
  "moves": "e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3 c6",
  "idea": "On frappe e4 tout de suite. La dame sort tôt mais se replie sur a5, une case sûre. Simple à apprendre.",
  "plans": [
   "Noirs : …Ff5, …e6, …Cbd7, structure solide type Caro-Kann.",
   "Blancs : gagner des temps sur la dame avec Fd2 et Cd5."
  ],
  "notes": {
   "1": "…d5 : attaque immédiate du pion e4.",
   "4": "Cc3 attaque la dame avec gain de temps.",
   "5": "…Da5 : la dame est à l'abri et cloue le cavalier c3."
  }
 },
 {
  "id": "gdr",
  "name": "Gambit dame refusé",
  "eco": "D30-D69",
  "cat": "d4",
  "side": "w",
  "moves": "d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 Nbd7",
  "idea": "Le « gambit » n'en est pas vraiment un : le pion c4 peut toujours être repris. Les Blancs luttent pour le centre, les Noirs tiennent d5.",
  "plans": [
   "Blancs : attaque de minorité b4-b5, ou pression sur l'aile roi.",
   "Noirs : libérer le jeu avec …c5 ou …e5."
  ],
  "notes": {
   "2": "c4 : on attaque d5 de côté.",
   "3": "…e6 soutient d5 (gambit refusé).",
   "6": "Fg5 cloue le cavalier qui défend d5."
  }
 },
 {
  "id": "gda",
  "name": "Gambit dame accepté",
  "eco": "D20-D29",
  "cat": "d4",
  "side": "b",
  "moves": "d4 d5 c4 dxc4 Nf3 Nf6 e3 e6 Bxc4 c5 O-O a6",
  "idea": "Les Noirs prennent le pion sans chercher à le garder : ils obtiennent un jeu libre et frappent le centre avec …c5.",
  "plans": [
   "Noirs : …c5, …a6, …b5, développer le fou en b7.",
   "Blancs : pion isolé d4 dynamique, jeu de pièces actif."
  ],
  "notes": {
   "3": "…dxc4 : on accepte.",
   "8": "Le pion est repris : matériel égal.",
   "9": "…c5 frappe d4."
  }
 },
 {
  "id": "slave",
  "name": "Défense slave",
  "eco": "D10-D19",
  "cat": "d4",
  "side": "b",
  "moves": "d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5",
  "idea": "Défendre d5 avec …c6 garde la diagonale du fou c8 ouverte. Très fiable, jouée par tous les champions.",
  "plans": [
   "Noirs : …Ff5, …e6, …Fb4 et …O-O.",
   "Blancs : e3/e4 pour reprendre c4 et dominer le centre."
  ],
  "notes": {
   "3": "…c6 : solide, et le fou c8 reste libre.",
   "7": "…dxc4 puis le fou sort en f5.",
   "8": "a4 empêche …b5 qui garderait le pion."
  }
 },
 {
  "id": "londres",
  "name": "Système de Londres",
  "eco": "D02",
  "cat": "d4",
  "side": "w",
  "moves": "d4 d5 Bf4 Nf6 e3 e6 Nf3 c5 c3 Nc6 Nbd2 Bd6 Bg3 O-O Bd3",
  "idea": "Un système plutôt qu'une ouverture : on joue presque toujours les mêmes coups (d4, Ff4, e3, Cf3, c3, Fd3). Parfait pour se construire un répertoire vite.",
  "plans": [
   "Blancs : pyramide c3-d4-e3, Ce5 et attaque sur le roque.",
   "Noirs : …c5 et …Db6 pour viser b2."
  ],
  "notes": {
   "2": "Ff4 sort AVANT e3, sinon le fou serait enfermé.",
   "8": "c3 : la pyramide est en place.",
   "12": "Fg3 : on garde le fou face à …Fd6."
  }
 },
 {
  "id": "estind",
  "name": "Est-indienne",
  "eco": "E60-E99",
  "cat": "d4",
  "side": "b",
  "moves": "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5 Ne7",
  "idea": "Les Noirs laissent le centre aux Blancs, puis le contre-attaquent avec …e5 et lancent une attaque …f5-f4 sur le roi.",
  "plans": [
   "Noirs : …Ce8 ou …Cd7, puis …f5, …f4, …g5 : assaut sur le roque.",
   "Blancs : attaque à l'aile dame avec c5 et b4."
  ],
  "notes": {
   "3": "…g6 : fianchetto du fou.",
   "11": "…e5 : la poussée centrale thématique.",
   "14": "d5 ferme le centre : chacun attaque sur son aile."
  }
 },
 {
  "id": "nimzo",
  "name": "Nimzo-indienne",
  "eco": "E20-E59",
  "cat": "d4",
  "side": "b",
  "moves": "d4 Nf6 c4 e6 Nc3 Bb4 Qc2 O-O a3 Bxc3+ Qxc3",
  "idea": "Le fou b4 cloue le cavalier c3 et empêche e4. Les Noirs cèdent souvent la paire de fous contre des pions doublés blancs.",
  "plans": [
   "Noirs : contrôler e4, …d5 ou …b6 + …Fb7.",
   "Blancs : utiliser la paire de fous, ouvrir le jeu."
  ],
  "notes": {
   "5": "…Fb4 : le clouage qui définit la Nimzo.",
   "6": "Dc2 évite les pions doublés.",
   "9": "Les Noirs donnent la paire de fous mais gagnent du temps."
  }
 },
 {
  "id": "anglaise",
  "name": "Ouverture anglaise",
  "eco": "A20-A29",
  "cat": "d4",
  "side": "w",
  "moves": "c4 e5 Nc3 Nf6 g3 d5 cxd5 Nxd5 Bg2 Nb6 Nf3 Nc6",
  "idea": "Une sicilienne inversée avec un temps de plus pour les Blancs. Jeu de position, fianchetto du fou roi.",
  "plans": [
   "Blancs : Fg2 sur la grande diagonale, pression sur b7 et d5.",
   "Noirs : occuper le centre avec …e5 et …d5."
  ],
  "notes": {
   "0": "c4 contrôle d5 de côté.",
   "4": "g3 prépare le fianchetto.",
   "8": "Fg2 vise toute la diagonale jusqu'à b7."
  }
 },
 {
  "id": "benko",
  "name": "Gambit Benko",
  "eco": "A57-A59",
  "cat": "gambit",
  "side": "b",
  "moves": "d4 Nf6 c4 c5 d5 b5 cxb5 a6 bxa6 Bxa6 Nc3 d6",
  "idea": "Gambit positionnel : un pion contre des colonnes a et b ouvertes et une pression durable à l'aile dame, même en finale.",
  "plans": [
   "Noirs : …g6, …Fg7, …O-O, tours en a8 et b8, dame en a5.",
   "Blancs : consolider avec e4, Fxf1, g3."
  ],
  "notes": {
   "5": "…b5 : le gambit.",
   "9": "Le fou reprend en a6 : les colonnes a et b sont ouvertes."
  }
 },
 {
  "id": "budapest",
  "name": "Gambit de Budapest",
  "eco": "A51-A52",
  "cat": "gambit",
  "side": "b",
  "moves": "d4 Nf6 c4 e5 dxe5 Ng4 Bf4 Nc6 Nf3 Bb4+",
  "idea": "Une contre-attaque surprise contre 1.d4 : le pion e5 sera souvent récupéré, avec des pièces noires très actives.",
  "plans": [
   "Noirs : récupérer e5 avec …Cc6 et …De7, puis …Fb4.",
   "Blancs : garder le pion avec Ff4 et Cf3."
  ],
  "notes": {
   "3": "…e5 : le gambit.",
   "5": "…Cg4 attaque e5 immédiatement.",
   "9": "…Fb4+ : développement avec échec."
  }
 },
 {
  "id": "legal",
  "name": "Piège : le mat de Légal",
  "eco": "C41",
  "cat": "piege",
  "side": "w",
  "moves": "e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6 Nxe5 Bxd1 Bxf7+ Ke7 Nd5#",
  "idea": "Le clouage du cavalier f3 n'est qu'apparent : les Blancs « donnent » la dame et matent avec trois pièces mineures. Leçon : un clouage sur la dame n'est pas absolu.",
  "plans": [
   "Ne jamais prendre une dame sans vérifier les échecs adverses.",
   "Après 8.Cxe5, les Noirs doivent jouer 8…dxe5 et rester avec une pièce de moins."
  ],
  "notes": {
   "5": "…Fg4 cloue le cavalier sur la dame.",
   "7": "…g6 ? est l'erreur : …Cc6 était nécessaire.",
   "8": "Cxe5 !! Le cavalier ignore le clouage.",
   "9": "…Fxd1 ?? La dame est prise… mais",
   "10": "Fxf7+ : échec, le roi doit avancer.",
   "12": "Cd5# : trois pièces mineures suffisent."
  }
 },
 {
  "id": "stafford",
  "name": "Piège : gambit Stafford",
  "eco": "C42",
  "cat": "piege",
  "side": "b",
  "moves": "e4 e5 Nf3 Nf6 Nxe5 Nc6 Nxc6 dxc6 d3 Bc5 Bg5 Nxe4 Bxd8 Bxf2+ Ke2 Bg4#",
  "idea": "Un gambit douteux mais rempli de pièges à faible niveau. Ici les Blancs clouent naïvement le cavalier f6 et reçoivent un mat de fous.",
  "plans": [
   "Pour les Blancs : jouer d3, Fe2, O-O calmement et garder le pion.",
   "Pour les Noirs : jeu de pièces rapide, viser f2."
  ],
  "notes": {
   "5": "…Cc6 : on offre le pion e5 pour du développement.",
   "10": "Fg5 ?? semble attaquer la dame…",
   "11": "…Cxe4 ! le cavalier libère la dame.",
   "13": "…Fxf2+ : le roi ne peut pas reprendre.",
   "15": "…Fg4# : la dame en d8 n'a servi à rien."
  }
 },
 {
  "id": "englund",
  "name": "Piège : gambit Englund",
  "eco": "A40",
  "cat": "piege",
  "side": "b",
  "moves": "d4 e5 dxe5 Nc6 Nf3 Qe7 Bf4 Qb4+ Bd2 Qxb2 Bc3 Bb4 Qd2 Bxc3 Qxc3 Qc1#",
  "idea": "Un gambit risqué contre 1.d4 qui cache un mat célèbre : la dame noire ramasse b2 puis mate en c1.",
  "plans": [
   "Pour les Blancs : 4.Dd5 ou 5.Cc3 évitent le piège.",
   "Pour les Noirs : coups rapides et actifs, viser b2."
  ],
  "notes": {
   "5": "…De7 attaque e5 et prépare …Db4+.",
   "9": "…Dxb2 attaque la tour et le fou.",
   "12": "Dd2 ?? semble tout tenir…",
   "15": "…Dc1# : le roi est enfermé par ses propres pièces."
  }
 },
 {
  "id": "berger",
  "name": "Piège : le coup du berger",
  "eco": "C20",
  "cat": "piege",
  "side": "w",
  "moves": "e4 e5 Bc4 Nc6 Qh5 Nf6 Qxf7#",
  "idea": "Le mat le plus connu des débutants : fou et dame visent f7. À connaître surtout pour le parer !",
  "plans": [
   "Défense : 3…g6 ou 3…De7 empêchent le mat.",
   "Sortir la dame si tôt est un risque quand l'adversaire se défend bien."
  ],
  "notes": {
   "2": "Fc4 vise f7.",
   "4": "Dh5 : double menace sur e5 et f7.",
   "5": "…Cf6 ?? attaque la dame mais oublie f7.",
   "6": "Dxf7# : la dame est protégée par le fou."
  }
 }
];
