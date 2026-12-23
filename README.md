# Échiquier école

Application personnelle pour progresser aux échecs, dans l'esprit de chess.com : parties contre des bots calibrés en Elo (250 à 3190) avec un coach qui note chaque coup, leçons interactives, exercices classés, ouvertures, mats, parties célèbres, et **revue complète de chaque partie** (précision, notes des coups, graphique, moments clés). Les parties et leurs analyses sont gardées dans **Neon** ; la page Progrès en tire la courbe de précision, la grille contre les bots et des exercices tirés de tes propres erreurs.

Next.js 16, React 19, TypeScript, Tailwind 4, Stockfish 19 (NNUE) dans le navigateur. Tout le contexte pour Claude Code est dans [CLAUDE.md](CLAUDE.md).

## Déployer sur Vercel avec Neon

1. **Projet Vercel :** sur [vercel.com/new](https://vercel.com/new), importe ce dépôt. Framework détecté : **Next.js**. Ne change rien (`npm install` copie Stockfish dans `public/engine`, puis `next build`).
2. **Neon :** onglet **Storage** > **Create Database** > **Neon**, région **Frankfurt (eu-central-1)** (les fonctions tournent à `fra1`). Vercel ajoute `DATABASE_URL`. Si tu as déjà un projet Neon, copie sa chaîne de connexion dans **Settings > Environment Variables** sous `DATABASE_URL` (idéalement avec le rôle limité `chess_app`, voir `db/schema.sql`).
3. **Protéger tes parties :** ajoute `ACCESS_CODE` (un code de ton choix, demandé une fois par navigateur) et, si tu veux, `MAX_GAMES` (200 par défaut, 50 minimum).
4. **Redéployer**, puis ouvrir `/api/health` : tu dois voir `"db": true`. La table `games` se crée au premier appel si elle manque.

Sans base, l'app marche quand même : les parties restent dans le navigateur (60 au plus).

## Travailler en local

```bash
npm install
npm run dev            # http://localhost:3000
npm run typecheck && npm run lint
npm test               # unitaires, légalité du contenu, exercices vérifiés par Stockfish 19, API sur Postgres en mémoire
npm run test:e2e       # Playwright : échiquier, prémouvements, flèches, revue, responsive, sécurité
npm run test:ladder    # échelle des bots en auto-jeu (long)
```

Pour utiliser ta vraie base : `vercel env pull .env.local`.

## Utiliser l'app

- **Jouer :** choisis un bot, ta couleur et une cadence. Le coach note chaque coup et propose le meilleur quand tu te trompes. La partie est enregistrée à la fin ; « Lancer la revue de partie » ouvre l'analyse complète.
- **Flèches :** clic droit + glisser (rouge ; Maj vert, Alt bleu, Ctrl jaune). Clic droit simple : case marquée. Clic gauche : tout s'efface.
- **Bot sur mesure et nulle :** règle l'Elo exact du bot, ou prends « À ton niveau ». Le bouton « Nulle » propose le partage : le bot accepte s'il est moins bien ou si la partie est équilibrée et longue.
- **Systèmes :** Ouvertures, puis un système (Londres, Colle, Torre, Caro-Kann…). Lis les chapitres, rejoue-les de mémoire, puis « S'entraîner contre un bot » : il répond avec les défenses du guide.
- **Précision d'une partie importée :** Analyse, « Importer une partie », puis colle un PGN ou une FEN avec ses coups. La partie n'est enregistrée que si tu le demandes. Dans Mes parties, « Calculer la précision » traite toutes les parties importées d'un coup.
- **Nom des ouvertures :** affiché pendant la partie, dans la revue et l'analyse. L'explorateur cherche dans 3 300 noms.
- **Prémouvements :** joue pendant que le bot réfléchit, plusieurs à la suite ; clic droit ou Échap pour annuler.
- **Mes parties :** importe un PGN de chess.com ou Lichess, indique ta couleur, l'analyse démarre.
- **Clavier :** ← → pour parcourir les coups.

## Licences

Code : Apache 2.0. Stockfish 19 : GPL v3 (servi tel quel depuis `/engine`, voir `public/engine/COPYING.txt` et `public/STOCKFISH-COPYING.txt`). Pièces : jeu de Colin M. L. Burnett (Wikimedia Commons), utilisé sous licence BSD. chess.js : BSD-2.

Noms d'ouvertures : recueil [lichess-org/chess-openings](https://github.com/lichess-org/chess-openings) (CC0), traduit en français.
