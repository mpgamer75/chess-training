---
name: Échiquier école
description: Entraîneur d'échecs personnel en français, présenté comme une feuille de partie de club.
colors:
  ink: "#2340b0"
  ink-hover: "#1b3393"
  ink-tint: "#e2e8fb"
  on-ink: "#f4f6fe"
  paper: "#f3f5fa"
  sheet: "#fbfcfe"
  sheet-2: "#eaeef8"
  rule: "#d3daec"
  rule-strong: "#a7b5d8"
  text: "#131a31"
  muted: "#4f5a7a"
  faint: "#7a84a3"
  carbon-yellow: "#f2d65c"
  carbon-pink: "#ef9fb4"
  danger: "#c22f1c"
  danger-tint: "#fbe6e2"
  ok: "#2d7a3a"
  ok-tint: "#e2f2e2"
  square-light: "#e8ecf5"
  square-dark: "#8195c3"
  night-paper: "#0d1120"
  night-sheet: "#141a2d"
  night-rail: "#121836"
  night-ink: "#a5b6ff"
  night-ink-fill: "#3a57dc"
typography:
  headline:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "30px"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.012em"
  title:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 600
    lineHeight: 1.5
  body:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: 1.4
    fontVariation: "'wdth' 78"
  numeral:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    fontFeature: "'tnum' 1"
rounded:
  board: "3px"
  sm: "4px"
  md: "6px"
  lg: "8px"
spacing:
  gutter-mobile: "16px"
  gutter-desktop: "32px"
  stack: "12px"
  stage-gap: "24px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.on-ink}"
    rounded: "{rounded.md}"
    height: "44px"
    padding: "0 16px"
  button-primary-hover:
    backgroundColor: "{colors.ink-hover}"
  button-secondary:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    height: "44px"
    padding: "0 16px"
  button-ghost:
    textColor: "{colors.muted}"
    rounded: "{rounded.md}"
    height: "44px"
    padding: "0 16px"
  button-danger:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.danger}"
    rounded: "{rounded.md}"
    height: "44px"
  panel:
    backgroundColor: "{colors.sheet}"
    rounded: "{rounded.lg}"
  scoresheet-move-active:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.on-ink}"
    rounded: "3px"
    height: "36px"
  segmented-selected:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    height: "36px"
  rail:
    backgroundColor: "{colors.ink}"
    textColor: "#dfe5fb"
    width: "88px"
---

# Design System: Échiquier école

## Overview

**Creative North Star: "La feuille de partie du club"**

L'application se lit comme la feuille de partie FFE qu'un joueur de club remplit à la table : papier blanc froid, filets bleutés, encre bleue au stylo. L'encre porte la navigation (le rail), l'action principale et la sélection, rien d'autre. Les états du jeu empruntent aux copies carbone : jaune pour le dernier coup, rose pour les prémouvements. La liste des coups n'est pas une liste, c'est une feuille réglée avec ses colonnes N°, Blancs, Noirs et sa case Résultat qu'un tampon vient remplir en fin de partie.

La densité est celle d'un outil d'entraînement, pas d'une vitrine : l'échiquier prend toute la hauteur disponible, le panneau latéral empile bulle du bot, note du coach, feuille de partie et commandes. Le monde refuse le gris anthracite et le vert de la catégorie ; seules les couleurs de notation des coups, imposées par le produit, reprennent celles de chess.com. Le thème sombre est une nuit d'encre, pas un gris neutre.

L'interface est en français ; les noms de composants et de rôles ci-dessous sont ceux du code.

**Key Characteristics:**
- Une couleur par fonction : encre = action et sélection, carbone jaune = dernier coup, carbone rose = prémouvement, rouge = danger.
- Feuilles plates sur papier, séparées par des filets, sans ombre au repos.
- Archivo partout, en largeur étroite pour les en-têtes de colonnes, chiffres tabulaires pour tout ce qui se compte.
- Rectangles à petits rayons (3 à 8 px).
- Un seul moment animé décoratif : le tampon du résultat.

## Colors

Papier froid et encre bleue, deux carbones pour les états, et un jeu de couleurs de notation fixé par le produit.

### Primary
- **Encre de feuille de partie** (ink): fond du rail, bouton principal, coup actif de la feuille de partie, interrupteur activé, anneau de focus, pendule en marche. En sombre, l'encre de texte s'éclaircit (night-ink) et l'encre de remplissage devient night-ink-fill.
- **Encre appuyée** (ink-hover): survol du bouton principal.
- **Teinte d'encre** (ink-tint): survol des coups de la feuille, avatar du bot, sélection de texte, élément actif de la feuille « Plus ».

### Secondary
- **Carbone jaune** (carbon-yellow): surbrillance du dernier coup sur l'échiquier (à 62 % d'opacité) et fond des indices de leçon (à 25 %).
- **Carbone rose** (carbon-pink): cases des prémouvements (le rose plus soutenu `rgb(232 112 145 / 0.55)` sur l'échiquier) et messages de file de prémouvements (à 30 %).

### Neutral
- **Papier** (paper): fond de page.
- **Feuille** (sheet): panneaux, feuille de partie, dialogues, boutons secondaires.
- **Feuille ombrée** (sheet-2): bandes d'en-tête et de pied de la feuille de partie, fond du sélecteur segmenté, survol fantôme.
- **Filet** (rule) et **filet appuyé** (rule-strong): lignes de la feuille, bordures des panneaux ; le filet appuyé borde les boutons secondaires et sépare l'en-tête des lignes.
- **Texte**, **gris d'encre** (muted), **gris pâle** (faint): texte, texte secondaire, numéros de ligne et états vides.
- **Danger / Juste** (danger, ok, et leurs teintes): abandon, pendule sous 20 s, réponse fausse ; réponse juste.

### Échiquier
Le thème « encre » par défaut (square-light, square-dark) prolonge la feuille. Les thèmes Tournoi, Bois, Ardoise et Carbone ne changent que les cases et les coordonnées. Flèches et marques suivent chess.com : rouge `#e0533d`, vert `#4f9a2f`, bleu `#3f7fd6`, jaune `#e9b42a`.

### Couleurs de notation (contrainte produit)
Brillant `#1baca6`, Très bon `#5c8bb0`, Meilleur `#81b64c`, Excellent `#96bc4b`, Bon `#97af8b`, Théorie `#a88865`, Imprécision `#f0c15c`, Erreur `#ffa459`, Occasion manquée `#ff7769`, Gaffe `#fa412d` (source : `GRADES` dans `src/lib/review.ts`). Elles reprennent chess.com pour que les réflexes d'Henri restent valables. Ce ne sont pas des couleurs du monde : ne pas les réutiliser hors de la notation des coups, ne pas les modifier.

### Named Rules
**The One Ink Rule.** L'encre n'apparaît que sur le rail, l'action principale d'un groupe, la sélection et le focus. Si deux boutons pleins à l'encre se côtoient, l'un des deux est secondaire.

**The Carbon Copy Rule.** Le jaune signifie « dernier coup », le rose signifie « prémouvement ». Ils ne servent jamais de décoration ni d'accent de marque.

**The Symbol Rule.** Une couleur de notation s'affiche toujours avec son symbole (!!, !, ★, ✓, ◆, ?!, ?, ✕, ??) et son nom accessible, jamais seule.

## Typography

**Display Font:** Archivo (avec ui-sans-serif, system-ui)
**Body Font:** Archivo
**Label Font:** Archivo en largeur étroite (axe `wdth` à 78 %, classe `condensed`)

**Character:** Une seule famille grotesque, robuste et lisible à petite taille, dont l'axe de largeur imite les en-têtes imprimés serrés d'un formulaire officiel.

### Hierarchy
- **Headline** (700, 26 px sur téléphone, 30 px dès 640 px, interligne serré, -0,012em): le titre h1 de chaque page, suivi d'une seule phrase d'introduction en gris d'encre. Pas de surtitre.
- **Title** (600, 15 px): noms des joueurs, titres de panneaux, coups de la feuille de partie (500).
- **Body** (400, 15 px, interligne 1,5): texte courant, explications du coach et des leçons ; largeur limitée à environ 62ch pour les introductions.
- **Small** (400 à 500, 13 à 14 px): Elo, pièces prises, aides, infobulles.
- **Label** (600, 11 à 12 px, étroit): en-têtes de colonnes N°, Blancs, Noirs, Résultat ; libellés du rail.
- **Numeral** (700, 20 px, tabulaire): pendule. Toute valeur comptée (Elo, numéros de coup, précision, avantage) utilise les chiffres tabulaires.

### Named Rules
**The Form Header Rule.** La largeur étroite est réservée aux en-têtes de colonnes et aux libellés du rail, comme sur un formulaire imprimé. Le texte courant reste en largeur normale.

**The Tabular Rule.** Un chiffre qui peut changer ou s'aligner en colonne est tabulaire.

## Layout

Coque à deux colonnes à partir de 1024 px : un rail d'encre de 88 px, fixe sur toute la hauteur, puis le contenu. En dessous de 1024 px, le rail devient une barre d'onglets de 64 px en bas d'écran (cinq destinations, plus une feuille « Plus » qui monte du bas), avec la zone sûre de l'iPhone respectée.

Les écrans de jeu (Jouer, leçon, exercice, revue) utilisent la scène : l'échiquier prend la plus grande taille que permettent la hauteur (`100dvh - 156px`) et la largeur restante, bandeaux joueurs de 48 px dessus et dessous ; à droite, une colonne de 340 à 440 px, collante et défilable, empile les panneaux avec 12 px d'écart ; 24 px entre échiquier et colonne, largeur maximale 1400 px. Sur téléphone, l'échiquier va de bord à bord, les commandes passent dessous puis la colonne.

Les pages de contenu (accueil, cours, ouvertures, mats, progrès) sont centrées entre 1000 et 1160 px de large, avec 16 px de marge latérale et 24 px en haut sur téléphone, 32 px des deux sur grand écran. Rien ne déborde à 360 px. Toute cible tactile fait au moins 44 px (boutons 44 px, onglets 64 px, interrupteurs dans une ligne de 44 px).

## Elevation & Depth

Le système est plat. Les feuilles reposent sur le papier, distinguées par la teinte (paper, sheet, sheet-2) et un filet de 1 px, jamais par une ombre. L'ombre ne sert qu'aux couches qui flottent réellement au-dessus de la page.

### Shadow Vocabulary
- **Couche flottante** (`box-shadow: 0 2px 6px rgb(20 33 90 / 0.12), 0 12px 32px rgb(20 33 90 / 0.14)`, plus sombre en thème nuit): dialogues (réglages, code d'accès), infobulles des graphiques, notification, sélecteur de promotion.
- **Pièce saisie** (`filter: drop-shadow(0 6px 8px rgb(0 0 0 / 0.28))` et échelle 1,08): la pièce tenue pendant un glisser.

### Named Rules
**The Flat Sheet Rule.** Un panneau posé sur la page n'a pas d'ombre. Seul ce qui recouvre autre chose (dialogue, infobulle, pièce en main) en reçoit une.

## Shapes

Rectangles à petits rayons, tirés du formulaire : 3 px pour l'échiquier, les cases de la feuille de partie et le tampon ; 4 px pour les segments ; 6 px pour boutons, avatars et pendule ; 8 px pour les panneaux et dialogues. Le cercle est réservé aux éléments fonctionnels : pastilles de notation, points de coup légal, interrupteurs, barres de progression. La case Résultat vide a une bordure en tirets, comme une case à remplir.

## Components

### Buttons
Une seule famille, nette et sans fioritures.
- **Shape:** rayon 6 px ; hauteurs 36, 44 (par défaut) et 48 px ; graisse 600.
- **Primary:** fond encre, texte on-ink, survol encre appuyée.
- **Secondary:** fond feuille, filet appuyé ; au survol, bordure et texte passent à l'encre.
- **Ghost:** texte gris d'encre, survol sur feuille ombrée.
- **Danger:** comme secondaire, texte rouge, bordure rouge au survol.
- **States:** transition 150 ms des couleurs, pression à 98 %, désactivé à 45 % d'opacité, focus par contour encre de 2 px décalé de 2 px.

### Segmented control
Fond feuille ombrée bordé du filet appuyé ; l'option choisie devient une feuille avec texte à l'encre et un filet intérieur. Segments de 36 px de haut, 44 px de large minimum.

### Cards / Containers (Panel)
- **Corner Style:** 8 px.
- **Background:** feuille.
- **Shadow Strategy:** aucune (voir Elevation & Depth).
- **Border:** filet de 1 px.

### Navigation
Rail d'encre à libellés étroits de 11 px sous des icônes Phosphor de 24 px ; l'élément actif prend une icône pleine, un fond blanc à 15 % et le texte blanc. Sur téléphone, barre d'onglets d'encre de même logique ; la feuille « Plus » est une feuille à coins supérieurs arrondis sur fond assombri.

### Scoresheet (signature)
La feuille de partie : en-tête optionnel « Nom » avec les deux joueurs, bande d'en-têtes N° / Blancs / Noirs en étroit sur feuille ombrée, lignes réglées de 36 px avec numéros en gris pâle tabulaire, colonnes séparées par des filets. Le coup affiché devient une case pleine à l'encre ; le survol, une teinte d'encre. La pastille de notation se place dans la marge droite de la case. Le pied « Résultat » contient une case en tirets où le résultat arrive en tampon à l'encre (bordure 2 px, rotation de -4°, animation de 380 ms). Au moins huit lignes, même vides, pour que la feuille ait l'air d'une feuille.

### Player bar
Bandeau de 48 px : avatar carré de 40 px (encre pour le joueur, teinte d'encre pour le bot), nom et Elo tabulaire, pièces prises superposées et avantage matériel, pendule à droite (encre en marche, rouge sous 20 s, feuille ombrée à l'arrêt).

### Board
Échiquier rendu par dégradé conique, rayon 3 px, coordonnées dans les coins des cases. Dernier coup en carbone jaune, sélection en encre à 32 %, prémouvements en rose, échec en halo rouge radial, coups légaux en points et anneaux bleu nuit à 24 %, pastille de notation au coin de la case d'arrivée. Glissement des pièces de 200 ms interruptible ; tout mouvement est coupé sous `prefers-reduced-motion`.

## Do's and Don'ts

### Do:
- **Do** réserver l'encre (#2340b0) au rail, à l'action principale, à la sélection et au focus.
- **Do** marquer le dernier coup en carbone jaune et les prémouvements en carbone rose, et nulle part ailleurs.
- **Do** séparer les feuilles du papier par un filet de 1 px et une teinte, sans ombre.
- **Do** utiliser les chiffres tabulaires pour Elo, pendules, numéros de coups et pourcentages.
- **Do** garder les couleurs de notation exactes de `GRADES` et toujours avec leur symbole.
- **Do** tenir 44 px minimum pour toute cible tactile et vérifier à 360 px.

### Don't:
- **Don't** utiliser de gris anthracite ni le vert chess.com comme couleur d'interface ; le vert ne vient que des notations, des flèches, du thème d'échiquier Tournoi et de la réponse juste (ok).
- **Don't** mettre d'ombre sur un panneau posé ; l'ombre est réservée aux couches flottantes.
- **Don't** dépasser 8 px de rayon sur un conteneur posé dans la page.
- **Don't** ajouter de surtitre au-dessus d'un titre de page : un h1 et une phrase.
- **Don't** animer pour décorer : le tampon du résultat est le seul moment animé décoratif.
