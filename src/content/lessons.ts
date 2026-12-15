import type { Lesson } from './types';

export const LESSONS: Lesson[] = [
 {
  "id": "valeurs",
  "title": "Valeur des pièces",
  "unit": "Les bases",
  "level": "Débutant",
  "minutes": 6,
  "summary": "Chaque pièce a une valeur approximative en points de pion : pion 1, cavalier 3, fou 3, tour 5, dame 9. Le roi est inestimable.",
  "steps": [
   {
    "kind": "text",
    "title": "Théorie",
    "body": [
     "Chaque pièce a une valeur approximative en points de pion : pion 1, cavalier 3, fou 3, tour 5, dame 9. Le roi est inestimable.",
     "Ces chiffres servent à juger les échanges. Donner un fou (3) contre une tour (5), c'est « gagner la qualité ».",
     "Mais l'activité compte autant : un cavalier centralisé vaut souvent plus qu'une tour enfermée."
    ],
    "fen": "r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4"
   },
   {
    "kind": "puzzle",
    "title": "À toi",
    "fen": "4k3/8/8/3q4/8/8/3R4/3RK3 w - - 0 1",
    "goal": "Gagne du matériel : la dame noire est sur la colonne d.",
    "solution": [
     "Rxd5"
    ],
    "hints": [
     "Regarde toutes les prises et tous les échecs."
    ],
    "explain": "Bien joué."
   }
  ]
 },
 {
  "id": "principes",
  "title": "Les 5 principes de l'ouverture",
  "unit": "Ouverture",
  "level": "Débutant",
  "minutes": 6,
  "summary": "1. Contrôler le centre (e4, d4, e5, d5) avec les pions et les pièces.",
  "steps": [
   {
    "kind": "text",
    "title": "Théorie",
    "body": [
     "1. Contrôler le centre (e4, d4, e5, d5) avec les pions et les pièces.",
     "2. Développer les pièces mineures (cavaliers puis fous) avant de sortir la dame.",
     "3. Roquer tôt pour mettre le roi à l'abri et connecter les tours.",
     "4. Ne pas jouer deux fois la même pièce sans raison.",
     "5. Ne pas prendre de pions « empoisonnés » si cela coûte du développement."
    ]
   },
   {
    "kind": "demo",
    "title": "Exemple commenté",
    "fen": "start",
    "intro": "Suis les coups un par un et lis le commentaire.",
    "moves": [
     {
      "san": "e4",
      "say": "Un pion au centre : il libère le fou f1 et la dame.",
      "arrows": [
       [
        "e2",
        "e4",
        "g"
       ]
      ]
     },
     {
      "san": "e5",
      "say": "Les Noirs font de même."
     },
     {
      "san": "Nf3",
      "say": "Développement + attaque de e5.",
      "arrows": [
       [
        "f3",
        "e5",
        "g"
       ]
      ]
     },
     {
      "san": "Nc6",
      "say": "Défense naturelle."
     },
     {
      "san": "Bc4",
      "say": "Le fou sort sur une diagonale active vers f7.",
      "arrows": [
       [
        "c4",
        "f7",
        "g"
       ]
      ]
     },
     {
      "san": "Bc5",
      "say": "Symétrie."
     },
     {
      "san": "O-O",
      "say": "Roque : le roi est à l'abri, la tour entre en jeu. Six coups, quatre pièces actives."
     }
    ]
   },
   {
    "kind": "puzzle",
    "title": "À toi",
    "fen": "rnbqkb1r/pppp1ppp/5n2/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3",
    "goal": "Joue le coup qui développe une pièce ET défend e4.",
    "solution": [
     "Nc3"
    ],
    "accept": [
     "d3",
     "Bd3"
    ],
    "hints": [
     "Regarde toutes les prises et tous les échecs."
    ],
    "explain": "Bien joué."
   }
  ]
 },
 {
  "id": "dev",
  "title": "Développement et tempo",
  "unit": "Ouverture",
  "level": "Débutant",
  "minutes": 6,
  "summary": "Un « tempo » est un coup. Gagner un tempo, c'est développer une pièce tout en forçant l'adversaire à réagir.",
  "steps": [
   {
    "kind": "text",
    "title": "Théorie",
    "body": [
     "Un « tempo » est un coup. Gagner un tempo, c'est développer une pièce tout en forçant l'adversaire à réagir.",
     "Exemple type : la dame adverse sort trop tôt, et vous la chassez en développant vos pièces.",
     "Ici, après 1.e4 d5 2.exd5 Dxd5, le coup 3.Cc3 attaque la dame : les Noirs doivent perdre un temps."
    ]
   },
   {
    "kind": "demo",
    "title": "Exemple commenté",
    "fen": "start",
    "intro": "Suis les coups un par un et lis le commentaire.",
    "moves": [
     {
      "san": "e4",
      "say": ""
     },
     {
      "san": "d5",
      "say": "Défense scandinave."
     },
     {
      "san": "exd5",
      "say": ""
     },
     {
      "san": "Qxd5",
      "say": "La dame est au centre… mais exposée."
     },
     {
      "san": "Nc3",
      "say": "Tempo ! Développement avec attaque de la dame.",
      "arrows": [
       [
        "c3",
        "d5",
        "g"
       ]
      ]
     },
     {
      "san": "Qa5",
      "say": "La dame recule."
     },
     {
      "san": "d4",
      "say": "Les Blancs ont deux pièces actives et le centre ; les Noirs ont surtout bougé leur dame."
     }
    ]
   },
   {
    "kind": "puzzle",
    "title": "À toi",
    "fen": "rnb1kbnr/ppp1pppp/8/3q4/8/8/PPPP1PPP/RNBQKBNR w KQkq - 0 3",
    "goal": "Développe une pièce avec gain de temps sur la dame.",
    "solution": [
     "Nc3"
    ],
    "hints": [
     "Regarde toutes les prises et tous les échecs."
    ],
    "explain": "Bien joué."
   }
  ]
 },
 {
  "id": "fourchette",
  "title": "La fourchette",
  "unit": "Tactique",
  "level": "Débutant",
  "minutes": 6,
  "summary": "Une pièce attaque deux cibles à la fois. L'adversaire ne peut en sauver qu'une.",
  "steps": [
   {
    "kind": "text",
    "title": "Théorie",
    "body": [
     "Une pièce attaque deux cibles à la fois. L'adversaire ne peut en sauver qu'une.",
     "Le cavalier est le roi de la fourchette, car il saute et attaque des cases de couleurs différentes.",
     "Cherchez les cases d'où votre cavalier toucherait le roi et une pièce lourde."
    ]
   },
   {
    "kind": "demo",
    "title": "Exemple commenté",
    "fen": "r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1",
    "intro": "Suis les coups un par un et lis le commentaire.",
    "moves": [
     {
      "san": "Nc7+",
      "say": "Échec ET attaque de la tour a8.",
      "arrows": [
       [
        "c7",
        "e8",
        "g"
       ],
       [
        "c7",
        "a8",
        "g"
       ]
      ]
     },
     {
      "san": "Kd7",
      "say": "Le roi doit bouger."
     },
     {
      "san": "Nxa8",
      "say": "La tour tombe."
     }
    ]
   },
   {
    "kind": "puzzle",
    "title": "À toi",
    "fen": "2r3k1/5ppp/8/3N4/8/8/5PPP/6K1 w - - 0 1",
    "goal": "Trouve la fourchette du cavalier.",
    "solution": [
     "Ne7+",
     "Kf8",
     "Nxc8"
    ],
    "hints": [
     "Regarde toutes les prises et tous les échecs."
    ],
    "explain": "Bien joué."
   }
  ]
 },
 {
  "id": "clouage",
  "title": "Le clouage",
  "unit": "Tactique",
  "level": "Débutant",
  "minutes": 6,
  "summary": "Une pièce ne peut pas bouger car elle protège une pièce plus importante derrière elle.",
  "steps": [
   {
    "kind": "text",
    "title": "Théorie",
    "body": [
     "Une pièce ne peut pas bouger car elle protège une pièce plus importante derrière elle.",
     "Clouage absolu : derrière, il y a le roi. La pièce clouée n'a légalement pas le droit de bouger.",
     "Exploitez un clouage en attaquant la pièce clouée une deuxième fois, par exemple avec un pion."
    ]
   },
   {
    "kind": "demo",
    "title": "Exemple commenté",
    "fen": "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3",
    "intro": "Suis les coups un par un et lis le commentaire.",
    "moves": [
     {
      "san": "Bb5",
      "say": "Le fou cloue… pas encore : d7 est libre. Mais si le pion d7 bouge, c6 sera cloué au roi.",
      "arrows": [
       [
        "b5",
        "e8",
        "g"
       ]
      ]
     },
     {
      "san": "d6",
      "say": "Maintenant c6 est cloué : il ne peut plus bouger."
     },
     {
      "san": "d4",
      "say": "Les Blancs attaquent le centre pendant que le cavalier est paralysé."
     }
    ]
   },
   {
    "kind": "puzzle",
    "title": "À toi",
    "fen": "4k3/8/2n5/1B6/3P4/8/8/4K3 w - - 0 1",
    "goal": "Le cavalier c6 est cloué : attaque-le avec un pion, il ne peut pas fuir.",
    "solution": [
     "d5",
     "Kd7",
     "dxc6+"
    ],
    "hints": [
     "Regarde toutes les prises et tous les échecs."
    ],
    "explain": "Bien joué."
   }
  ]
 },
 {
  "id": "enfilade",
  "title": "L'enfilade",
  "unit": "Tactique",
  "level": "Débutant",
  "minutes": 6,
  "summary": "C'est un clouage à l'envers : la pièce de valeur est devant. Elle doit s'écarter et découvre celle qui est derrière.",
  "steps": [
   {
    "kind": "text",
    "title": "Théorie",
    "body": [
     "C'est un clouage à l'envers : la pièce de valeur est devant. Elle doit s'écarter et découvre celle qui est derrière.",
     "Les pièces à longue portée (fou, tour, dame) créent des enfilades.",
     "Le cas typique : échec au roi, le roi bouge, la dame derrière est perdue."
    ]
   },
   {
    "kind": "demo",
    "title": "Exemple commenté",
    "fen": "8/8/B7/3k4/8/2K5/8/7q w - - 0 1",
    "intro": "Suis les coups un par un et lis le commentaire.",
    "moves": [
     {
      "san": "Bb7+",
      "say": "Échec sur la diagonale… et la dame est derrière le roi.",
      "arrows": [
       [
        "b7",
        "h1",
        "g"
       ]
      ]
     },
     {
      "san": "Kd6",
      "say": "Le roi s'écarte."
     },
     {
      "san": "Bxh1",
      "say": "La dame tombe."
     }
    ]
   },
   {
    "kind": "puzzle",
    "title": "À toi",
    "fen": "8/8/8/q2k4/8/8/8/6KR w - - 0 1",
    "goal": "Trouve l'enfilade : le roi et la dame noirs sont sur la même rangée.",
    "solution": [
     "Rh5+",
     "Kd6",
     "Rxa5"
    ],
    "hints": [
     "Regarde toutes les prises et tous les échecs."
    ],
    "explain": "Bien joué."
   }
  ]
 },
 {
  "id": "decouverte",
  "title": "Attaque à la découverte et double échec",
  "unit": "Tactique",
  "level": "Débutant",
  "minutes": 6,
  "summary": "Une pièce bouge et démasque une attaque d'une autre pièce derrière elle. La pièce qui bouge peut elle-même attaquer quelque chose : deux menaces en un coup.",
  "steps": [
   {
    "kind": "text",
    "title": "Théorie",
    "body": [
     "Une pièce bouge et démasque une attaque d'une autre pièce derrière elle. La pièce qui bouge peut elle-même attaquer quelque chose : deux menaces en un coup.",
     "Le double échec est la version la plus violente : le roi est attaqué deux fois, il ne peut que fuir.",
     "La partie Réti-Tartakower (1910) se termine par un double échec suivi d'un mat."
    ]
   },
   {
    "kind": "demo",
    "title": "Exemple commenté",
    "fen": "GAME:reti:18",
    "intro": "Suis les coups un par un et lis le commentaire.",
    "moves": [
     {
      "san": "Bg5+",
      "say": "Double échec : le fou g5 et la tour d1 attaquent le roi.",
      "arrows": [
       [
        "g5",
        "d8",
        "g"
       ],
       [
        "d1",
        "d8",
        "g"
       ]
      ]
     },
     {
      "san": "Kc7",
      "say": ""
     },
     {
      "san": "Bd8#",
      "say": "Mat. Réti-Tartakower, Vienne 1910."
     }
    ]
   },
   {
    "kind": "puzzle",
    "title": "À toi",
    "fen": "4k3/8/8/8/8/8/4B3/q3R1K1 w - - 0 1",
    "goal": "Un seul coup de fou fait un double échec, ce qui interdit …Dxe1. Puis la dame tombe.",
    "solution": [
     "Bb5+",
     "Kd8",
     "Rxa1"
    ],
    "accept": [
     "Bh5+"
    ],
    "hints": [
     "Regarde toutes les prises et tous les échecs."
    ],
    "explain": "Bien joué."
   }
  ]
 },
 {
  "id": "kq",
  "title": "Mater avec Dame + Roi",
  "unit": "Finales",
  "level": "Débutant",
  "minutes": 6,
  "summary": "Méthode : la dame se place à un saut de cavalier du roi adverse pour le réduire, case par case, vers un bord.",
  "steps": [
   {
    "kind": "text",
    "title": "Théorie",
    "body": [
     "Méthode : la dame se place à un saut de cavalier du roi adverse pour le réduire, case par case, vers un bord.",
     "Attention au pat ! Si le roi adverse n'a plus aucun coup et n'est pas en échec, c'est nul.",
     "Quand le roi est au bord, rapprochez votre roi, puis donnez le mat avec la dame protégée."
    ]
   },
   {
    "kind": "demo",
    "title": "Exemple commenté",
    "fen": "8/8/8/4k3/8/8/8/3QK3 w - - 0 1",
    "intro": "Suis les coups un par un et lis le commentaire.",
    "moves": [
     {
      "san": "Qd3",
      "say": "La dame coupe la colonne d et la 3e rangée : le roi noir est dans une boîte."
     },
     {
      "san": "Kf4",
      "say": ""
     },
     {
      "san": "Qe2",
      "say": "À un saut de cavalier du roi : la boîte rétrécit."
     },
     {
      "san": "Kg3",
      "say": ""
     },
     {
      "san": "Qe4",
      "say": "On serre encore."
     },
     {
      "san": "Kh3",
      "say": ""
     },
     {
      "san": "Qf4",
      "say": "Le roi est coincé sur les colonnes g et h. Attention au pat : laisse-lui toujours au moins un coup."
     },
     {
      "san": "Kg2",
      "say": ""
     },
     {
      "san": "Qg4+",
      "say": "La dame suit le roi, toujours à un saut de cavalier."
     },
     {
      "san": "Kh2",
      "say": ""
     },
     {
      "san": "Kf2",
      "say": "Le roi blanc arrive : le roi noir n'a plus qu'une case, h1."
     },
     {
      "san": "Kh1",
      "say": ""
     },
     {
      "san": "Qh5#",
      "say": "Mat : la dame donne échec sur la colonne h, le roi blanc garde g1 et g2."
     }
    ]
   },
   {
    "kind": "practice",
    "title": "Contre l'ordinateur",
    "fen": "8/8/8/4k3/8/8/8/3QK3 w - - 0 1",
    "goal": "Mate l'ordinateur avec Dame + Roi (moins de 20 coups).",
    "win": "mate",
    "tips": []
   }
  ]
 },
 {
  "id": "kr",
  "title": "Mater avec Tour + Roi",
  "unit": "Finales",
  "level": "Débutant",
  "minutes": 6,
  "summary": "Plus délicat : la tour coupe le roi sur une colonne ou une rangée, le roi blanc vient en opposition.",
  "steps": [
   {
    "kind": "text",
    "title": "Théorie",
    "body": [
     "Plus délicat : la tour coupe le roi sur une colonne ou une rangée, le roi blanc vient en opposition.",
     "Opposition : les deux rois face à face avec une case entre eux. Un échec de la tour à ce moment repousse le roi adverse.",
     "Quand le roi adverse est sur la dernière rangée en opposition, l'échec de la tour est mat."
    ]
   },
   {
    "kind": "demo",
    "title": "Exemple commenté",
    "fen": "4k3/8/4K3/8/8/8/8/7R w - - 0 1",
    "intro": "Suis les coups un par un et lis le commentaire.",
    "moves": [
     {
      "san": "Rh8#",
      "say": "Les rois sont en opposition, la tour donne échec sur la dernière rangée : mat.",
      "arrows": [
       [
        "h8",
        "e8",
        "g"
       ]
      ]
     }
    ]
   },
   {
    "kind": "practice",
    "title": "Contre l'ordinateur",
    "fen": "8/8/3k4/8/8/8/8/R3K3 w - - 0 1",
    "goal": "Mate l'ordinateur avec Tour + Roi.",
    "win": "mate",
    "tips": []
   }
  ]
 },
 {
  "id": "kr2",
  "title": "L'escalier des deux tours",
  "unit": "Finales",
  "level": "Débutant",
  "minutes": 6,
  "summary": "Les deux tours travaillent en alternance : l'une coupe une rangée, l'autre donne échec sur la suivante.",
  "steps": [
   {
    "kind": "text",
    "title": "Théorie",
    "body": [
     "Les deux tours travaillent en alternance : l'une coupe une rangée, l'autre donne échec sur la suivante.",
     "Le roi adverse recule rangée par rangée jusqu'au bord. Pas besoin du roi !",
     "Si le roi adverse s'approche d'une tour, déplacez-la loin sur la même rangée."
    ]
   },
   {
    "kind": "demo",
    "title": "Exemple commenté",
    "fen": "8/8/8/3k4/8/8/R7/1R2K3 w - - 0 1",
    "intro": "Suis les coups un par un et lis le commentaire.",
    "moves": [
     {
      "san": "Rb4",
      "say": "La tour b coupe la 4e rangée."
     },
     {
      "san": "Kc5",
      "say": ""
     },
     {
      "san": "Rh4",
      "say": "Trop près du roi : on éloigne la tour."
     },
     {
      "san": "Kd5",
      "say": ""
     },
     {
      "san": "Ra5+",
      "say": "Échec : le roi recule."
     },
     {
      "san": "Ke6",
      "say": ""
     },
     {
      "san": "Rh6+",
      "say": ""
     },
     {
      "san": "Kd7",
      "say": ""
     },
     {
      "san": "Ra7+",
      "say": ""
     },
     {
      "san": "Ke8",
      "say": ""
     },
     {
      "san": "Rh8#",
      "say": "Mat de l'escalier."
     }
    ]
   },
   {
    "kind": "practice",
    "title": "Contre l'ordinateur",
    "fen": "8/8/8/3k4/8/8/R7/1R2K3 w - - 0 1",
    "goal": "Mate l'ordinateur avec deux tours.",
    "win": "mate",
    "tips": []
   }
  ]
 }
];
