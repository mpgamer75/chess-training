---
version: 1
slug: "src-app-layout-tsx"
primary_target: "src/app/layout.tsx"
related_targets: ["src/app"]
---

# Surface brief: application Échiquier école (toutes les pages)

Mode: Operate. Public: un joueur francophone qui s'entraîne (Henri), sur ordinateur portable et iPhone, sessions courtes.
Tâches: jouer contre un bot calibré, suivre une leçon, résoudre des exercices, analyser une partie, suivre ses progrès.
Contraintes: réflexes chess.com (échiquier, notes de coups et leurs couleurs), français, cibles 44 px, rien ne déborde à 360 px.

## Direction contract

THESIS: L'application est une feuille de partie de club. Elle refuse le gris anthracite et le vert « chess.com » de la catégorie : le papier est blanc froid, l'encre bleue de la feuille FFE porte la navigation et les actions, et le coup joué s'écrit sur des lignes numérotées.

OWN-WORLD: Fond papier #f3f5fa, feuilles #fbfcfe, filets bleutés #d3daec ; encre #2340b0 réservée au rail, aux actions principales et à la sélection ; copie carbone jaune #f2d65c pour le dernier coup, rose #ef9fb4 pour les prémouvements. Archivo (largeur étroite pour les en-têtes de colonnes), chiffres tabulaires. Rectangles à rayon 4 à 8 px, aucune ombre décorative. Sombre : nuit d'encre #0d1120.

STORY: On ouvre, on joue tout de suite (revanche ou bot à son niveau), le coach note chaque coup, la partie s'enregistre, la revue explique les erreurs, la page Progrès montre la tendance et transforme les gaffes en exercices.

FIRST VIEWPORT: Sur l'écran Jouer, l'échiquier occupe toute la hauteur disponible à gauche, bandeaux joueurs dessus et dessous ; à droite, la bulle du bot, la note du coach, la feuille de partie numérotée qui remplit la colonne, puis Indice, Reprendre, Retourner, Abandonner. Sur téléphone, l'échiquier va de bord à bord, le rail devient une barre d'onglets.

FORM: Feuille de partie FFE et grille américaine du club ; candidat 3 de ma liste ordonnée. seed:ecea617d502b9349. Signature : la liste des coups EST une feuille de partie (lignes numérotées, colonnes Blancs et Noirs, notes dans la marge, case Résultat tamponnée en fin de partie) et la page Progrès présente une grille contre les bots (1, ½, 0). Emprunts déclarés : une couleur par fonction (signalétique d'aéroport), la couleur de la meilleure ligne réservée à la ligne active (course d'orientation), densité des modules de statistiques (web japonais).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
