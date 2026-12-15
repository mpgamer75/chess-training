# Échiquier école

Application pour progresser aux échecs, dans l'esprit de chess.com : cours, ouvertures et gambits, mats construits depuis le premier coup, parties célèbres, parties contre Stockfish avec coach, et **revue complète de chaque partie** (précision, notes des coups, graphique, moments clés). Les parties et leurs analyses sont gardées dans une base **Neon** (200 par défaut, 50 minimum).

Tout le contexte pour Claude Code (architecture, règles, formules d'analyse, design) est dans [CLAUDE.md](CLAUDE.md).

## Déployer sur Vercel avec Neon (environ 10 minutes)

### 1. Mettre le code sur GitHub
```bash
cd echiquier-ecole
git init && git add . && git commit -m "Échiquier école"
gh repo create echiquier-ecole --private --source=. --push   # ou crée le dépôt sur github.com puis git push
```

### 2. Créer le projet Vercel
1. Sur [vercel.com/new](https://vercel.com/new), importe le dépôt `echiquier-ecole`.
2. Framework : **Other**. Vercel lit `vercel.json` (build `npm run build`, dossier `public`). Ne change rien.
3. Clique sur **Deploy**. Le site marche déjà, mais garde les parties seulement dans le navigateur tant que la base n'est pas branchée.

### 3. Brancher Neon
1. Dans le projet Vercel : onglet **Storage** > **Create Database** > **Neon**.
2. Choisis la région **Frankfurt (eu-central-1)**, la plus proche de Paris et des fonctions (`fra1`).
3. Connecte la base au projet pour les environnements Production et Preview. Vercel ajoute `DATABASE_URL` tout seul.

Si tu as déjà un projet Neon : copie sa chaîne de connexion dans **Settings > Environment Variables** sous le nom `DATABASE_URL`.

### 4. Protéger tes parties
Dans **Settings > Environment Variables**, ajoute :

| Variable | Valeur | Rôle |
|---|---|---|
| `ACCESS_CODE` | un code de ton choix | demandé une fois par navigateur avant de lire ou d'écrire tes parties |
| `MAX_GAMES` | `200` (optionnel) | nombre de parties gardées, 50 minimum |

Sans `ACCESS_CODE`, n'importe qui connaissant l'adresse peut voir et supprimer tes parties.

### 5. Redéployer
**Deployments** > dernier déploiement > **Redeploy**. Ouvre ensuite `https://<ton-projet>.vercel.app/api/health` : tu dois voir `"db": true`. La table `games` se crée toute seule au premier appel.

### Variante en ligne de commande
```bash
npm i -g vercel
vercel link                     # crée ou relie le projet
vercel env add ACCESS_CODE      # puis ajoute Neon depuis l'onglet Storage du tableau de bord
vercel --prod
```

## Travailler en local
```bash
npm install
npm run dev:local     # http://localhost:3000, avec une base Postgres en mémoire (aucun compte nécessaire)
npm test              # tests de l'API et vérification de toutes les lignes d'échecs
```
Pour utiliser ta vraie base Neon en local : `vercel env pull .env` puis `DATABASE_URL=… npm run dev:local`.

## Utiliser l'app
- **Jouer :** la partie est sauvegardée automatiquement à la fin (mat, nulle ou abandon). Le bouton « Sauvegarder et analyser » ouvre tout de suite la revue.
- **Mes parties :** clique sur une partie, choisis la profondeur (Rapide à Très précise) et lance l'analyse. Elle tourne dans ton navigateur avec Stockfish, puis est enregistrée dans Neon : la prochaine ouverture est instantanée.
- **Importer :** colle un PGN exporté de chess.com ou Lichess dans « Mes parties ». Indique la couleur que tu jouais pour que la précision affichée soit la tienne.
- **Flèches :** clic droit + glisser (rouge ; Shift vert, Alt bleu, Ctrl jaune). Clic gauche pour effacer.
- **Prémouvements :** joue pendant que Stockfish réfléchit ; clic droit ou Échap pour annuler.

## Licences
Stockfish 10 (GPL v3, voir `public/STOCKFISH-COPYING.txt`), chess.js 0.10.3 (BSD-2).
