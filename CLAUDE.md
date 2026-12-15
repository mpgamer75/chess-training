# Échiquier école : instructions, règles et contexte

Ce fichier est lu par Claude Code à chaque session sur ce dépôt. Il résume ce que l'app fait, pourquoi elle est construite ainsi, et les règles à suivre pour la modifier sans la casser.

## Contexte

- **Utilisateur :** Henri, francophone, joue pour progresser. Il veut une app qui **imite chess.com** pour s'entraîner : mêmes réflexes, mêmes couleurs de notation, mêmes raccourcis.
- **Langue :** toute l'interface et tous les textes sont en **français**. La notation affichée est française (R, D, T, F, C) ; les données internes restent en SAN anglaise (K, Q, R, B, N).
- **But du déploiement :** Vercel (page statique + fonctions Node) avec Neon (Postgres) pour garder **au moins 50 parties** (200 par défaut) avec leur analyse complète.
- **Origine :** l'app a d'abord été construite comme un artifact Claude (page HTML unique). Elle garde cette forme : pas de framework, une seule page, ce qui la rend légère et facile à reprendre.

## Ce que fait l'app (onglets)

| Onglet (hash) | Contenu |
|---|---|
| Cours `#cours` | 10 leçons : valeur des pièces, principes d'ouverture, tempo, fourchette, clouage, enfilade, découverte, finales R+D, R+T, deux tours. Théorie, exemple animé, exercice ou partie contre l'ordinateur. |
| Ouvertures `#ouvertures` | 28 lignes (ouvertes, semi-ouvertes, 1.d4, gambits, pièges) avec idée, plans, commentaires coup par coup, mode entraînement « rejoue la ligne ». |
| Mats `#mats` | 16 mats **construits depuis le premier coup** (construction → à toi → reconnaître), puis 15 motifs et finales depuis la position. |
| Exercices `#exercices` | Série de tous les exercices, avec série en cours et meilleure série. |
| Parties `#parties` | 6 parties célèbres commentées, lecture auto, « devine le coup du vainqueur ». |
| Jouer `#jouer` | Partie contre Stockfish (5 niveaux), coach qui note chaque coup, prémouvements, flèches, sauvegarde automatique en fin de partie. |
| Mes parties `#revue`, `#revue-<id>` | Liste des parties sauvegardées, import PGN, **revue de partie façon chess.com** (précision, graphique, tableau des notes, moments clés, meilleur coup en flèche verte, « Trouver mieux », « Rejouer à partir d'ici »). |
| Analyse `#analyse` | Analyse libre : FEN/PGN, deux camps, 3 meilleures lignes, chemin vers le mat. |

Les hash ne contiennent que lettres, chiffres et tirets (`mats-c-caro`, `revue-<uuid>`). Le routage coupe au **premier** tiret.

## Architecture

```
public/            ce que Vercel sert
  index.html       GÉNÉRÉ par scripts/build.mjs, ne pas éditer à la main
  stockfish.wasm.js, stockfish.wasm, stockfish.js   Stockfish 10 (GPL, voir STOCKFISH-COPYING.txt)
src/
  shell.html       structure HTML + CSS (tokens, mise en page)
  data.js          contenu : OPENINGS, OCATS, LESSONS, MATES, GAMES, CONSTRUCTS
  app.js           toute la logique client, dans un bloc { … } (aucune variable globale)
api/               fonctions Vercel (Node, signature Web : export function GET(request))
  health.js        GET  : la base répond-elle, faut-il un code ?
  games.js         GET liste, POST création (purge au-delà de MAX_GAMES)
  game.js          GET / PUT / DELETE ?id=<uuid>
lib/db.js          client Neon, schéma auto, validation, code d'accès
db/schema.sql      même schéma, pour psql
scripts/build.mjs  assemble src/ + chess.js en public/index.html
scripts/dev-local.mjs  serveur local qui imite Vercel, avec Postgres en mémoire (PGlite)
tests/             api.test.mjs (PGlite), data.test.mjs (légalité de toutes les lignes)
```

- **chess.js 0.10.3** est inliné dans la page (API : `move`, `moves({verbose})`, `undo`, `fen`, `in_checkmate`, `load_pgn`, `header`…). Ne pas passer à 1.x sans réécrire les appels (noms en camelCase différents).
- **Stockfish** tourne dans un Web Worker : `stockfish.wasm.js` d'abord, `stockfish.js` (asm.js) en secours, puis un petit moteur JS (`jsBest`) si aucun ne démarre. Une seule file de recherche (`sfRun`) : une analyse « stream » est arrêtée dès qu'une autre demande arrive. Toujours passer par `sfRun`, jamais `SF.w.postMessage` directement.
- **Stockage des parties** (`Store` dans app.js) : si `/api/health` répond `db: true`, tout passe par l'API Neon ; sinon (artifact Claude, fichier local, base absente) les parties vont dans `localStorage` (60 max). Le code client est le même dans les deux cas.
- **Sécurité :** si `ACCESS_CODE` est défini, chaque appel à l'API doit envoyer l'en-tête `x-access-code` (comparaison à temps constant). Le client le demande une fois dans une fenêtre et le garde dans le navigateur. Requêtes SQL toujours paramétrées (`$1`), jamais de concaténation. Les textes venant de la base ou d'un PGN passent par `esc()` avant d'entrer dans du HTML.

## Base Neon (production)

- Projet Neon `chess-training` (id `divine-rice-71789841`), région Frankfurt `aws-eu-central-1`, Postgres 17, branche `br-icy-forest-bgwriyq3`.
- La table `games` est créée par le propriétaire `neondb_owner`. L'app se connecte avec le rôle **`chess_app`** (lecture et écriture sur `games` seulement : ni CREATE, ni TRUNCATE). `ensureSchema()` ne crée la table que si elle manque, ce qui marche avec ce rôle.
- Contraintes en base : `result` et `player_color` dans des listes fermées, PGN ≤ 20 000 caractères, 1 à 600 demi-coups.
- Projet Vercel `chess-training` (équipe `team_Kn8LplazTN1LG9YF3xq2ZUVv`). Variables : `DATABASE_URL` et `ACCESS_CODE` (type sensible, production et preview), `MAX_GAMES=200`.

## Commandes

```
npm install
npm run build        # régénère public/index.html après toute modif de src/
npm test             # API contre Postgres en mémoire + légalité de toutes les données
npm run dev:local    # http://localhost:3000, API + base en mémoire, sans Neon
```

Après chaque modification : `npm run build && npm test`, puis vérifier visuellement (voir « Vérifier »).

## Règles pour le contenu d'échecs (data.js)

- **Tout coup ajouté doit passer `npm test`.** Le test rejoue chaque ouverture, partie, démo, exercice et mat construit, et vérifie que les lignes finissant par `#` sont bien mat. Ne jamais écrire une suite de coups de mémoire sans la faire valider.
- `notes` est indexé par **demi-coup, en partant de 0** : la note `4` s'affiche après le 5e demi-coup (`moves[4]`).
- Positions spéciales dans `fen` : `start`, `GAME:<id>:<n>`, `OPEN:<id>:<n>`, `OPEN0:<coups>`, `CON:<id>`.
- Un mat construit (`CONSTRUCTS`) part toujours de la position initiale : `pre` (coups) ou `game` + `cut`, puis `sol`. Pour une nouvelle construction, vérifier en plus avec Stockfish que la position critique a un **mat forcé** (les réponses de `sol` sont la meilleure défense).
- Les motifs de finale (`MATES`) partent de la position : couloir, arabe, épaulette, D+R, T+R… Henri a demandé de les garder ainsi.
- Les textes d'ouverture viennent de la théorie classique ; pas de statistiques ni de noms de joueurs inventés.

## Analyse et notation (façon chess.com)

Revue complète (`analyzeGame`) : chaque position est analysée par Stockfish en MultiPV 2 à la profondeur choisie (12 Rapide, 14 Normale, 16 Précise, 18 Très précise), puis une **passe de vérification** recalcule à profondeur +6 (max 22) les positions où les chances de gain bougent de 8 points ou plus, ou où un mat apparaît. Raison : Stockfish 10 rate des sacrifices à faible profondeur (dans la partie de l'Opéra, il ne voit pas 16.Db8+ en profondeur 12 et notait 15.Fxd7+ « gaffe »). Un coup identique au meilleur coup du moteur, ou un coup de théorie, a une perte de 0.

- Évaluation stockée côté Blancs en centipions ; mat = ±(10000 − 10·n).
- Chances de gain : `winp(cp) = 50 + 50·(2/(1+e^(−0.00368208·cp)) − 1)`.
- Perte d'un coup = `winp(avant, pour le joueur) − winp(après, pour le joueur)`, en points de pourcentage.
- Notes, dans l'ordre de priorité :
  - **Théorie** si le coup suit une ligne de `OPENINGS` (hors pièges) depuis la position initiale ;
  - **Meilleur** si le coup mate ;
  - **Occasion manquée** si un mat forcé existait et n'existe plus ;
  - **Brillant** (!!) si coup meilleur ou quasi (perte < 1) qui sacrifie au moins 2 points de matériel, sans que la position devienne perdante, y compris un sacrifice qui force le mat ;
  - **Très bon** (!) si c'est le seul bon coup (le 2e choix perd ≥ 15 points) ;
  - **Meilleur** (★) sinon pour le coup du moteur ;
  - puis Excellent < 2, Bon < 5, Imprécision < 10, Erreur < 20, Gaffe ≥ 20 (une « gaffe » dans une position déjà perdue devient « erreur »).
- Précision par coup : `103.1668·e^(−0.04354·perte) − 3.1669` ; précision de la partie = moyenne de la moyenne arithmétique et de la moyenne harmonique.
- Couleurs des notes (ne pas changer, elles imitent chess.com) : Brillant `#1baca6`, Très bon `#5c8bb0`, Meilleur `#81b64c`, Excellent `#96bc4b`, Bon `#97af8b`, Théorie `#a88865`, Imprécision `#f0c15c`, Erreur `#ffa459`, Occasion manquée `#ff7769`, Gaffe `#fa412d`.
- Le coach en direct (onglet Jouer) utilise une version plus rapide (profondeur 13, MultiPV 1) et des seuils un peu plus tolérants, avec un garde-fou en centipions : à faible profondeur, Stockfish 10 exagère les écarts (1.f3 sortait « gaffe »).

Format de `analysis` en base (JSONB) : `{ v, depth, engine, evals[n+1], plies[n]: {k, loss, best, bestSan, pv[≤10]}, acc: {w, b}, counts: {w:{k:nb}, b:{k:nb}}, at }`. L'API refuse une analyse dont la longueur ne correspond pas au nombre de coups.

Test de référence : la partie de l'Opéra (Morphy, 1858) en profondeur 12 doit donner environ 94 % pour les Blancs, Cxb5 et Txd7 « Brillant », Fxb5+, O-O-O et Td1 « Très bon », 10…cxb5 « Gaffe », 15.Fxd7+ « Meilleur ».

Import PGN : `cleanPgn()` accepte les exports chess.com et Lichess (horloges `{[%clk]}`, variantes, `$n`, `1...`, en-têtes sans ligne vide).

## Comportements chess.com à conserver

- **Flèches :** clic droit + glisser. Rouge par défaut, Shift vert, Alt bleu, Ctrl jaune. Clic droit sans glisser = case colorée. Flèche de cavalier en L. Un clic gauche efface tout ; jouer un coup aussi. Sur mobile, bouton « Mode flèches ».
- **Prémouvements :** pendant que Stockfish réfléchit, on peut enchaîner plusieurs coups à l'avance (cases rouges). Clic droit ou Échap annule. Un prémouvement devenu illégal est annulé avec un message.
- **Revue :** pastille de la note sur la case d'arrivée, meilleur coup en flèche verte quand le coup n'est pas bon, graphique cliquable, moments clés.
- **Barre d'évaluation** à gauche de l'échiquier, bandeaux joueurs avec pièces prises et avantage matériel.

## Design (ne pas dériver)

- Polices : **Schibsted Grotesk** (interface), **Noto Sans Symbols 2** (pièces, glyphes ♚♛♜♝♞♟ pleins, contour pour les blancs).
- Couleurs : échiquier `#ebecd0` / `#739552` ; dernier coup `#f5f682` / `#b9ca43` ; barre latérale `#17301a` ; accent `#3f7a1f` (`#86c04f` en sombre) ; laiton `#d39a2c` pour les flèches du moteur et le chemin vers le mat ; fond `#e7eae2` / `#121610`. Clair et sombre via `light-dark()`.
- Mise en page : barre latérale (bas de l'écran sur mobile), échiquier aussi grand que la hauteur le permet (`.bsize`), panneau de 420 px à droite.
- Animations : glissement des pièces en 320 ms (Web Animations API), fondu de la pièce prise, aucune animation qui ne répond pas à une action. Tout est coupé sous `prefers-reduced-motion`.
- Rythmes (objet `MS`) : lecture auto 1,8 s, réponse d'exercice 0,85 s, coup de Stockfish ≥ 0,75 s. Henri a trouvé l'ancienne version trop rapide : ne pas raccourcir.
- Les flèches ne sont redessinées que si elles changent (`B.akey`), sinon elles clignotent.
- Cibles tactiles ≥ 44 px, focus visible, rien ne déborde à 360 px de large.

## Règles d'écriture (textes de l'interface et docs)

- Français, phrases courtes et précises, en casse normale (pas de MAJUSCULES pour les libellés).
- Henri n'aime pas les tics d'écriture d'IA : pas de tiret cadratin, pas de structures en trois temps systématiques, pas de transitions toutes faites.
- Un bouton dit ce qu'il fait (« Lancer l'analyse complète », pas « Valider »). Les erreurs disent quoi faire, sans s'excuser.
- Notation française dans l'affichage : `fr(san)`.

## Vérifier un changement

1. `npm run build && npm test`
2. `npm run dev:local`, puis ouvrir les onglets touchés. Pour l'automatiser : Playwright (`python -m playwright` ou `npx playwright`) qui clique sur `[data-sq=e2]` puis `[data-sq=e4]` et prend une capture.
3. Pour une revue de partie : importer un PGN dans « Mes parties », attendre la fin de l'analyse, vérifier la précision, le graphique et les notes.

## Déploiement

Voir README.md. En bref : dépôt GitHub → projet Vercel → Storage > Neon (crée `DATABASE_URL`) → variable `ACCESS_CODE` → redéployer. Le schéma se crée tout seul au premier appel de `/api/health`. Région des fonctions : `fra1` (vercel.json), à aligner avec la région de la base Neon (choisir Frankfurt `eu-central-1`).

## Sécurité

- En-têtes dans `vercel.json` : CSP stricte (`connect-src 'self'`, `worker-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`), HSTS, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, COOP.
- Le build ajoute dans `index.html` une CSP par **empreintes SHA-256** des scripts intégrés : un script injecté ne peut pas s'exécuter. Toute modif de script passe donc par `npm run build`.
- `'wasm-unsafe-eval'` est nécessaire pour Stockfish WebAssembly, rien de plus large.
- Mauvais code d'accès : réponse 401 après 600 ms. L'analyse envoyée est revalidée et réécrite champ par champ côté serveur (notes dans une liste fermée, UCI et SAN contrôlés).

## Mobile et icônes

- Icônes dans `public/` : `favicon.ico` (16 à 64 px), `favicon.svg`, `apple-touch-icon.png` (180), `icon-192/512.png`, `manifest.webmanifest`. Ajout à l'écran d'accueil iPhone en mode application.
- Sous 760 px : barre d'onglets en bas (Cours, Ouvertures, Mats, Jouer, Mes parties, Plus) avec zone sûre iPhone, feuille « Plus » pour Exercices, Parties célèbres, Analyse ; contrôles en rangée défilante ; échiquier pleine largeur. Testé à 402 px (iPhone 17) et 430 px (iPhone 15 Pro Max).

## Pièges connus

- `public/index.html` est généré : toute modif directe est perdue au prochain build.
- Le Worker Stockfish doit être servi depuis la même origine (`/stockfish.wasm.js`) ; ne pas le charger depuis un CDN.
- Les unités `cqw` des pièces dépendent de `container-type:size` sur `.sq`.
- `render()` reconstruit tout l'échiquier : passer par `B.anim` pour animer et par `flashSq` pour colorer une case sans tout redessiner.
- Corps de requête Vercel limité à 4,5 Mo ; une analyse fait environ 20 à 60 Ko, l'API refuse au-delà de 800 Ko.
- Plan Hobby : fonctions limitées à 300 s, largement suffisant ici (l'analyse tourne dans le navigateur, pas sur le serveur).

## Pistes suivantes

- Estimation d'Elo de la partie à partir de la précision.
- Import direct des parties chess.com via leur API publique (`api.chess.com/pub/player/<pseudo>/games/<année>/<mois>`), depuis une fonction Vercel.
- Exercices générés à partir de ses propres gaffes (positions avant chaque « Gaffe » de « Mes parties »).
- Stockfish plus récent (16+, NNUE) si les fichiers wasm restent servis depuis la même origine.
