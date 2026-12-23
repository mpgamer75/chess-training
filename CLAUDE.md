@AGENTS.md

# Échiquier école : instructions, règles et contexte

Ce fichier est lu par Claude Code à chaque session. Il dit ce que fait l'app, pourquoi elle est construite ainsi, et les règles à suivre pour la modifier sans la casser. Le contexte produit est dans [PRODUCT.md](PRODUCT.md), la direction visuelle dans [DESIGN.md](DESIGN.md).

## Contexte

- **Utilisateur :** Henri, francophone, s'entraîne pour progresser. L'app **imite chess.com** : mêmes réflexes, mêmes couleurs de notation, mêmes raccourcis.
- **Langue :** tout est en **français**. Notation affichée française (R, D, T, F, C) via `fr(san)` ; les données restent en SAN anglaise (K, Q, R, B, N) et en UCI.
- **Un seul joueur.** Pas de comptes : un `ACCESS_CODE` partagé protège l'API.
- **Déploiement :** Vercel (Next.js) + Neon (Postgres) pour garder au moins 50 parties (200 par défaut) avec leur analyse.

## Pile

- **Next.js 16.5** (App Router, Turbopack), **React 19.3**, **TypeScript**, **Tailwind CSS 4** (jetons dans `src/app/globals.css`), **Motion** non utilisé pour l'instant, icônes **Phosphor**.
- **chess.js 1.4** (API camelCase : `isCheckmate`, `loadPgn`, `getHeaders`… ; `move()` lève une erreur si le coup est illégal : passer par `tryMove()` de `src/lib/chess.ts`).
- **Stockfish 19 lite single-thread (NNUE)** dans un Web Worker, copié par `scripts/copy-engine.mjs` (postinstall) dans `public/engine/` (ignoré par git). Un seul thread : pas besoin d'en-têtes COOP/COEP.
- **Neon** via `@neondatabase/serverless` dans des route handlers Node.
- Lire la doc versionnée dans `node_modules/next/dist/docs/` avant d'écrire du code Next (voir AGENTS.md).

## Pages (routes)

| Route | Contenu |
|---|---|
| `/` | Accueil : reprise de la partie en cours, partie à ton niveau, système à apprendre, revanche, bots à ton niveau, exercice du jour, leçon en cours, dernières parties. |
| `/jouer` (`?bot=<id>&color=w\|b\|r&fen=&ouverture=<ref>&reprendre=1`) | Partie contre 14 bots de 250 à 3190 ou un bot sur mesure (`custom-<elo>`), ouverture à travailler (`guide:londres` ou id de `OPENINGS`), nom de l'ouverture en direct, proposition de nulle, pendule facultative, coach, indice, reprise, prémouvements, sauvegarde auto. Partie en cours gardée après chaque coup (`ee.ongoing.v1`) et proposée à la reprise. `?fen=` : partie depuis une position (boutons dans la revue et l'analyse). Sans `color`, les raccourcis reprennent la couleur et la cadence de la dernière partie. |
| `/cours`, `/cours/[id]` | Leçons interactives par unités (bases, ouverture, tactique, stratégie, finales), progression. |
| `/exercices` (`?id=`, `?mode=erreurs`) | Exercices classés (tactiques + puzzles des leçons + motifs de mat), classement façon chess.com, série. Mode « Mes erreurs » : les erreurs, gaffes et occasions manquées de mes parties analysées, revues en répétition espacée (1, 3, 7, 21 jours, `ee.mistakes.v1`). |
| `/ouvertures`, `/ouvertures/[id]` | 11 systèmes, 28 lignes commentées, recherche, mode « Rejoue la ligne ». |
| `/ouvertures/systemes/[id]`, `/ouvertures/systemes/[id]/[chapitre]` | Guide d'un système (Londres, Jobava, Colle, Zukertort, Stonewall, Torre, attaque est-indienne, est-indien, Caro-Kann, scandinave, Stonewall hollandais) : pièces à placer, plans, réponses adverses, pièges. |
| `/ouvertures/explorer` (`?coups=d4_d5_Bf4`, `?q=`) | Joue des coups, l'app nomme l'ouverture et propose les suites ; recherche dans 3 300 noms. |
| `/mats`, `/mats/[id]` | 16 mats construits depuis le premier coup (construction, à toi, reconnaître) et 15 motifs. |
| `/parties`, `/parties/[id]` | 6 parties célèbres commentées, mode « Devine le coup ». |
| `/revue`, `/revue/[id]` (`?analyse=1`) | Mes parties, import PGN ou FEN (texte ou fichier, jusqu'à 50 parties) ou depuis chess.com / Lichess par pseudo, calcul groupé de la précision, revue complète façon chess.com. |
| `/stats` | Progrès : précision dans le temps, grille contre les bots, notes, ouvertures, tes erreurs en exercices. |
| `/analyse` (`?fen=`) | Analyse libre, 3 lignes, chemin vers le mat expliqué, bouton « Calculer la précision » sur la ligne affichée. |
| `/analyse/precision` (`?nouvelle=1`) | Mode Précision : une partie collée ou un fichier (PGN ou FEN) reçoit la revue complète sans être enregistrée ; bouton pour la garder dans Mes parties. |
| `/api/health`, `/api/games`, `/api/games/[id]` | API Neon. |
| `/api/import` (`?site=chesscom\|lichess&user=&max=`) | Dernières parties publiques d'un joueur, lues par le serveur (la CSP interdit l'appel depuis le navigateur). Code d'accès, pas de base. |

Les anciennes adresses `#cours`, `#revue-<id>`… sont redirigées par la coque (`Shell.tsx`).

## Architecture

```
src/
  app/                    routes (pages serveur fines qui rendent un composant client)
    api/                  route handlers Neon
    globals.css           jetons « Feuille de partie », styles de l'échiquier
    layout.tsx            coque, police Archivo, script de thème signé par le nonce
  proxy.ts                CSP à nonce par requête (Next 16 : proxy = ancien middleware)
  content/                contenu d'échecs typé (types.ts) : guides (systèmes), eco/ (noms d'ouvertures, généré), openings, lessons, tactics, mates, constructs, games, exercises
  lib/
    engine/uci.ts         Engine : file de recherche UCI unique, transport injectable (Worker ou Node)
    engine/browser.ts     deux workers : getEngine() (bots, coach rapide), getAnalysisEngine() (revue, analyse)
    bots.ts               bots calibrés, pickBotMove()
    review.ts             classification des coups, précision, analyzeGame(), moments clés, perf estimée
    openingBook.ts        noms d'ouvertures par position (chargé à la demande), openingLinks.ts : nom vers guide ou ligne
    lineBook.ts           répertoire consulté par position : bots et entraînement d'une ouverture
    explain.ts, describe.ts  explications en français
    chess.ts              notation française, FEN de référence, winp, matériel, PGN
    stats.ts, gameFacts.ts   statistiques pures (testées)
    client/store.ts       GameStore : adaptateur Neon (API) ou localStorage, même interface
    client/settings.tsx   réglages (thème, échiquier, sons, coach…)
    client/progress.ts    progression leçons et exercices (localStorage)
    server/db.ts          client Neon injectable, validation, code d'accès
  components/
    board/                Board (échiquier), Arrows, geometry
    game/                 Stage (mise en page), PlayerBar, Scoresheet, EvalBar, useKeyNav
    play/, review/, learn/, analysis/, stats/, home/, shell/, ui/
tests/
  unit/                   vitest : moteur, revue (partie de l'Opéra), contenu, exercices vérifiés par Stockfish, API (PGlite), stats, bots
  e2e/                    Playwright : coups, prémouvements, flèches, promotion, leçons, revue, responsive, sécurité
  ladder/                 échelle des bots en auto-jeu (long)
legacy/                   ancienne version (page unique), gardée pour référence
```

- **Moteur :** toujours passer par `Engine.search()` ; une recherche `interruptible` (analyse continue) cède sa place à la suivante. Un `stop` envoyé avant le `go` est différé (sinon il est perdu).
- **Stockage :** si `/api/health` répond `db: true`, `getStore()` renvoie l'adaptateur Neon, sinon localStorage (60 parties). Le code client est le même.
- **Progression des leçons et exercices :** dans le navigateur seulement, car le rôle Neon `chess_app` ne peut pas créer de table. Réglages > « Exporter ma progression » sauvegarde toutes les clés `ee.*` sauf le code d'accès (`src/lib/client/backup.ts`). Une leçon n'est terminée que si toutes ses questions, exercices et pratiques sont réussis (étapes réussies gardées dans `solved`).
- **Moteur planté :** une recherche sans réponse est arrêtée (garde : movetime + 10 s, 120 s, 10 min en analyse continue) puis le moteur est déclaré perdu ; `getEngine()` en recrée un, le bot réessaie une fois puis propose « Relancer le bot ».

## Base Neon (production)

- Projet Neon `chess-training` (id `divine-rice-71789841`), Frankfurt `aws-eu-central-1`, Postgres 17, branche `br-icy-forest-bgwriyq3`.
- Table `games` créée par `neondb_owner`. L'app se connecte avec **`chess_app`** (lecture et écriture sur `games` seulement). `ensureSchema()` ne crée la table que si elle manque. **Pas de nouvelle table ni de colonne sans passer par le propriétaire.** L'Elo du bot est stocké dans `level` (« Bot 1200 »).
- Contraintes : `result` et `player_color` en listes fermées, PGN ≤ 20 000 caractères, 1 à 600 demi-coups. Analyse revalidée champ par champ, refusée au-delà de 800 Ko.
- Vercel : `DATABASE_URL`, `ACCESS_CODE` (sensibles), `MAX_GAMES=200`. Région des fonctions `fra1` (`vercel.json`).

## Commandes

```
npm install            # copie aussi Stockfish dans public/engine
npm run dev            # http://localhost:3000 (sans DATABASE_URL : parties dans le navigateur)
npm run build
npm run typecheck && npm run lint
npm test               # vitest : unitaires + contenu + exercices vérifiés par Stockfish 19 (quelques minutes)
npm run test:e2e       # Playwright (démarre next dev sur 3100 si besoin)
npm run test:ladder    # échelle des bots en auto-jeu (long)
node scripts/shots.mjs /route nom [--dark]   # captures desktop + mobile dans .impeccable/review/
```

Après chaque modification : `npm run typecheck && npm run lint && npm test`, puis vérifier à l'œil (captures) et `npm run test:e2e` pour ce qui touche l'échiquier ou la revue.

## Noms d'ouvertures

- Source : `data/eco/*.tsv` (lichess-org/chess-openings, CC0, non modifié). `node scripts/build-eco.mjs` traduit et écrit `src/content/eco/book.json` et `lines.json` ; ne pas les modifier à la main. `--check` liste les mots restés en anglais.
- Le nom est retrouvé **par position** : la dernière position nommée de la partie gagne, les transpositions comptent. Les variantes Londres, Colle et Torre sont regroupées sous leur système. Format « Famille : variante » ; les statistiques regroupent par famille.
- `/revue/[id]` recalcule le nom depuis les coups, car les anciennes parties portent parfois un nom faux en base.
- Théorie : une position du livre compte comme « Théorie » seulement si le coup perd moins de 5 points (le recueil contient aussi de mauvaises ouvertures).

## Règles pour le contenu d'échecs (`src/content/`)

- **Tout coup ajouté doit passer `npm test`.** `content.test.ts` rejoue chaque ligne ; `puzzles.engine.test.ts` vérifie avec Stockfish 19 que le premier coup de chaque exercice est le seul gagnant (sauf `accept` ou mat), que chaque coup du joueur est le meilleur et que chaque réponse adverse est la meilleure défense. Ne jamais écrire une suite de coups de mémoire sans la faire valider.
- Guides (`guides.ts`) : `guides.engine.test.ts` vérifie à profondeur 14 que le camp qui apprend ne perd jamais 7,5 points sur un coup et ne finit pas sous -1, qu'un `piege` gagne vraiment et qu'un chapitre `eviter` perd vraiment. `notes` y est indexé par demi-coup de `moves`, sans compter `pre`.
- Une position qui illustre un principe sans tactique unique (« développe une pièce ») est une étape `quiz`, pas un `puzzle`.
- `notes` est indexé par **demi-coup, en partant de 0** : la note `4` s'affiche après `moves[4]`.
- Positions de référence : `start`, `GAME:<id>:<n>`, `OPEN:<id>:<n>`, `OPEN0:<coups>` (`resolveFen`).
- Un mat construit part de la position initiale (`pre` ou `game` + `cut`, puis `sol`).
- Pas de statistiques, de classements de vrais joueurs ni d'histoire inventés.

## Analyse et notation (façon chess.com)

`analyzeGame` : chaque position en MultiPV 2 à la profondeur choisie (12 Rapide, 14 Normale, 16 Précise, 18 Très précise), puis vérification à profondeur +6 (max 22) des positions où les chances de gain bougent de 8 points ou plus, ou où un mat apparaît. La classification (`classifyGame`) est une fonction pure.

- Évaluation côté Blancs en centipions ; mat = ±(10000 − 10·n). `winp(cp) = 50 + 50·(2/(1+e^(−0.00368208·cp)) − 1)`.
- Perte = `winp(avant) − winp(après)` du point de vue du joueur. Notes par priorité : Théorie (ligne de `OPENINGS` hors pièges), Meilleur si mat, Occasion manquée (mat forcé perdu), Brillant (meilleur ou perte < 1, sacrifie ≥ 2 points, position non perdante), Très bon (seul bon coup : le 2e choix perd ≥ 15), Meilleur ; puis Excellent < 2, Bon < 5, Imprécision < 10, Erreur < 20, Gaffe ≥ 20 (gaffe dans une position déjà perdue → erreur).
- Précision par coup `103.1668·e^(−0.04354·perte) − 3.1669` ; partie = moyenne des moyennes arithmétique et harmonique. « Performance estimée » : table de correspondance précision → Elo, présentée comme un repère approximatif.
- Couleurs (ne pas changer) : Brillant `#1baca6`, Très bon `#5c8bb0`, Meilleur `#81b64c`, Excellent `#96bc4b`, Bon `#97af8b`, Théorie `#a88865`, Imprécision `#f0c15c`, Erreur `#ffa459`, Occasion manquée `#ff7769`, Gaffe `#fa412d`. Toujours avec leur symbole, jamais la couleur seule.
- Coach en direct : profondeur 12, MultiPV 1, seuils plus tolérants avec garde-fou en centipions.
- **Référence (Stockfish 19, profondeur 12) :** partie de l'Opéra ≈ 98 % pour les Blancs ; Cxb5, Txd7 et Db8+ « Brillant » ; O-O-O et Td1 « Très bon » ; 9…b5 « Erreur ». (Stockfish 10 notait 10…cxb5 gaffe ; Stockfish 19 voit que la faute est 9…b5.)

### Import et mode Précision

- `parseGames` (`src/lib/importGames.ts`, pur, testé) lit tout : un ou plusieurs PGN, notation française, FEN suivie de coups, une FEN par ligne. Une FEN seule est une `position` : pas de coup, donc pas de précision, l'app propose de l'ouvrir dans l'analyse.
- Fichier de plusieurs parties : la couleur du joueur est déduite du nom présent dans toutes les parties.
- `runReview` (`src/lib/client/runReview.ts`) est le seul point d'entrée de la revue : `ReviewClient`, mode Précision et calcul groupé donnent donc les mêmes chiffres.
- `ReviewClient id={null}` affiche le brouillon de l'onglet (`ee.draft.v1`, sessionStorage, analyse comprise).
- Une partie peut partir d'une position avec les Noirs au trait : numéroter avec `moveNumber(startFen, i)`, jamais avec `i / 2`.

## Bots

- De 1320 à 3190 : `UCI_LimitStrength` + `UCI_Elo` de Stockfish (calibration de l'équipe Stockfish). Temps de réflexion 0,7 à 1,5 s.
- Sous 1320 : joueur simulé (`weakParams`, `weakMove`) : recherche courte en MultiPV, choix pondéré par la perte (softmax), et **fautes humaines** (`humanMove`) dont la fréquence (`mistake`) baisse avec l'Elo. Une faute humaine n'est jamais un coup au hasard : le bot joue le coup qui lui rapporte le plus tout de suite (mat, prise, promotion, échec, développement, centre) sans regarder la réponse adverse, sauf s'il fait attention (`care`, qui monte avec l'Elo). Il prend donc les pièces offertes et voit les mats en un, mais laisse des pièces en prise, comme un débutant.
- Calibration de décembre 2026, demandée « un peu plus fort » que la version à coups au hasard : `tests/ladder/versus-old.test.ts` (nouveau contre ancien au même Elo, 24 parties) donne 62 à 69 % (250 : 15/24, 1200 : 16,5/24). `tests/ladder/bot-ladder.test.ts` (16 parties par paire) : Inès bat Léo 11,5/16, Hugo bat Inès 11/16, Camille bat Hugo 9,5/16, Mathis bat Camille 14/16, Chloé bat Mathis 15/16, Antoine (Stockfish 1400) bat Chloé 15/16. Ancrage contre Stockfish UCI_Elo 1320 à 700 ms (`tests/ladder/anchor.test.ts`, `SIM_ELO=1320`, 16 parties) : le point 1320 marque 10/16 (l'ancien 5/10), le point 1200 7,5/16 (l'ancien 4/10). Une première version trop forte (+250 à +450 points, Chloé battait Antoine) a été corrigée grâce à ces tests. Petits échantillons : un ordre vérifié et un ancrage approximatif, pas une mesure fine.
- Ouvertures préférées par bot (`book` : ids de `OPENINGS` ou `guide:<id>`), suivies par position. Temps « humain » d'au moins 0,75 s, réduit seulement quand il reste moins de 45 s à la pendule.
- **Historique :** `pickBotMove` transmet les coups joués (`history`) : sans eux Stockfish ne voit pas les répétitions.
- **Bot sur mesure :** `custom-<elo>` (250 à 3190), mêmes réglages interpolés que les autres.
- **Nulle :** `acceptsDraw` (pur, testé) : jamais avant le 10e coup, oui si le bot est moins bien, ou si c'est égal après 30 coups.
- **Niveau estimé :** `playerRating`, Elo le plus vraisemblable sur les 30 dernières parties contre des bots (au moins 3).
- `tests/ladder/strength.test.ts` : chaque bot joue contre lui-même avec ses réglages réels, puis la revue de l'app (profondeur 12) donne sa précision et sa « performance estimée ». Mesure de décembre 2026, avant les fautes humaines (4 parties par bot) : performance au-dessus de l'Elo affiché à tous les niveaux (Léo 250 → 825, Mathis 1000 → 1425, Sofia 1600 → 2025, Élise 2500 → 2525). L'auto-jeu gonfle la précision : c'est un repère, pas une preuve.

## Comportements chess.com à conserver

- **Flèches :** clic droit + glisser. Rouge par défaut, Maj vert, Alt bleu, Ctrl jaune. Clic droit sans glisser = case marquée. Flèche de cavalier en L. Clic gauche ou coup joué : tout s'efface. Clic droit ou Échap : annule prémouvements et sélection.
- **Prémouvements :** en chaîne pendant que le bot réfléchit (cases rose carbone, position affichée avec les prémouvements joués). Un prémouvement devenu illégal annule la file avec un message.
- **Revue :** pastille de la note sur la case d'arrivée, meilleur coup en flèche verte, graphique cliquable, moments clés, « Trouver mieux ».
- **Clavier :** ← → pour parcourir, Début et Fin (ou ↑ ↓).

## Design

Direction « Feuille de partie » (voir DESIGN.md et `.impeccable/surfaces/`). Papier blanc froid, encre bleue de feuille de partie pour le rail et les actions, carbone jaune (dernier coup) et rose (prémouvements). Police Archivo. Échiquier « encre » par défaut, thèmes Tournoi, Bois, Ardoise, Carbone. Clair et sombre via `data-theme`. Animations : glissement des pièces 200 ms interruptible, tampon du résultat ; tout est coupé sous `prefers-reduced-motion`. Rythmes : lecture auto 1,8 s, réponse d'exercice 0,85 s, coup du bot ≥ 0,75 s (Henri trouvait l'ancienne version trop rapide).

### Couleurs de section, mise en page large, composants reactbits

- **Une couleur de copie carbone par section** (`--sec-*` dans `globals.css`, carte des routes dans `src/components/ui/sections.ts`) : Jouer encre, Cours vert, Exercices ambre, Mes parties et Progrès rose, Ouvertures sarcelle, Mats rouge, Parties célèbres violet, Analyse ardoise. Elle sert au rail (tuile blanche de l'élément actif), aux bandeaux `SectionBand` et aux pastilles. Les unités du cours reprennent ces couleurs.
- **Bandes d'Elo des bots** (`eloBand`) : Débutant vert, Club bleu, Expert violet, Maître rose, Moteur ardoise ; `--band-n` pour les fonds, `--band-n-ink` pour le texte.
- Contrastes vérifiés : texte de section ≥ 4,5:1 sur le papier et sur sa teinte, dans les deux thèmes.
- **Écrans de jeu sur ordinateur :** rail de 76 px, échiquier collé au rail haut de `100dvh − 116px`, panneau de `clamp(340px, 27vw, 480px)` à 640 px. Pages de contenu jusqu'à 1520 px.
- **reactbits.dev** (copiés dans `src/components/reactbits/`, ignorés par ESLint) : `CountUp` (chiffres de Progrès et précision de la revue, virgule décimale française), `SpotlightCard` (tuiles de bots, sans marge interne de base), `ClickSpark` en mode `onDemand` via `SparkLayer` (exercice résolu, partie gagnée, jamais au clic), `GlareHover` (bandeau « Reprendre » du cours). Tous respectent `prefers-reduced-motion`.
- **Sons :** synthétisés (Web Audio) pour évoquer une pièce en bois posée sur l'échiquier. Ce ne sont pas les fichiers de chess.com, qui leur appartiennent.

## Règles d'écriture

- Français, phrases courtes et précises, casse normale.
- Pas de tiret cadratin ni demi-cadratin (le test de contenu les refuse), pas de tics d'écriture d'IA.
- Un bouton dit ce qu'il fait (« Lancer l'analyse complète »). Les erreurs disent quoi faire, sans s'excuser.

## Sécurité

- `src/proxy.ts` : CSP par requête avec nonce et `'strict-dynamic'`, `'wasm-unsafe-eval'` (Stockfish), `worker-src 'self'`, `connect-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`. `style-src` garde `'unsafe-inline'` (attributs style rendus côté serveur). Toutes les pages sont donc rendues dynamiquement.
- `next.config.ts` : HSTS, `nosniff`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, COOP, pas de `X-Powered-By`.
- API : code d'accès en temps constant, 401 après 600 ms, SQL toujours paramétré, analyse réécrite champ par champ.
- Le Worker Stockfish est servi par la même origine (`/engine/`), jamais par un CDN.

## Pièges connus

- `public/engine/` est généré par `npm install` ; si le moteur ne démarre pas en local, lancer `npm run engine:copy`.
- Si le Chromium de Playwright n'est pas installé : `PW_CHROMIUM=/chemin/vers/chromium npm run test:e2e` (aussi pour `scripts/shots.mjs`).
- Git Bash réécrit les chemins `/route` passés à node : préfixer par `MSYS_NO_PATHCONV=1`.
- `usePuzzle` repart de zéro quand le tableau `solution` change d'identité : passer des tableaux stables (ceux du contenu).
- Les règles `react-hooks` de React 19 interdisent de lire une ref pendant le rendu : le contrôleur de partie publie un instantané (`snap`).

## Pistes suivantes

- Synchroniser la progression des leçons dans Neon (demande une table créée par le propriétaire).
- Pendule « Fischer » pour le bot plus fine.
