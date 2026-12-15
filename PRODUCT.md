# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Delegated: Next.js (App Router, latest stable) with React, TypeScript and Tailwind CSS, deployed on Vercel with Neon Postgres. Chosen because Vercel is the deploy target and route handlers replace the hand-written `api/` functions without a second backend; Stockfish runs client-side in a Web Worker served from the same origin.

## Users

One French-speaking player (Henri) training to improve. He plays and studies on a laptop and on an iPhone (installed to the home screen), in short sessions: a game against the computer, a lesson, a few exercises, then a review of what went wrong. He knows chess.com well and expects the same reflexes.

## Product Purpose

A personal chess trainer that reproduces what chess.com gives a club player: games against calibrated bots, a coach that grades every move, full game review (accuracy, move classifications, eval graph, key moments), interactive lessons, openings, mates and exercises. Every game and its analysis is kept in Neon so progress can be measured over time. Success: Henri can see his accuracy and rating estimate rise, and knows exactly which mistakes to drill next.

## Positioning

A private, ad-free, French chess.com for one player: the review and analytics are computed in his own browser with Stockfish and stored in his own database, and the exercises can come from his own blunders.

## Operating Context

- Sessions are short and repeated; the app is reopened from the iPhone home screen.
- Games are imported from chess.com and Lichess as PGN (clock comments, variations, NAGs tolerated).
- Analysis runs in the browser; the server only stores games (Vercel Hobby limits: 300 s functions, 4.5 MB bodies).

## Capabilities and Constraints

- Interface, lessons and docs are in French; displayed notation is French (R, D, T, F, C), stored data stays in English SAN and UCI.
- Single user. A shared `ACCESS_CODE` gates the API (constant-time compare, 600 ms delay on failure). No accounts.
- Neon table `games` is owned by `neondb_owner`; the app role `chess_app` can only read and write rows (no CREATE, no ALTER). Schema changes must stay compatible with that role or be applied by the owner.
- Move classification colours and names follow chess.com (Brillant, Très bon, Meilleur, Excellent, Bon, Théorie, Imprécision, Erreur, Occasion manquée, Gaffe).
- Board behaviour must match chess.com: drag and click moves, legal-move dots, premoves (chained), right-click arrows with modifier colours, square marks, promotion picker, flip, eval bar, captured material.
- Stockfish must be served from the same origin (CSP `worker-src 'self'`), never from a CDN.
- All chess content (openings, lessons, mates, games, exercises) must be validated by automated tests before it ships.

## Brand Commitments

- Name: « Échiquier école ».
- Writing: short precise French sentences, sentence case, no em dashes, no AI writing tics. A button says what it does. Errors say what to do.

## Evidence on Hand

- Content in the repo: 28 opening lines, 16 mates built from move one, 15 mate patterns, 10 lessons, 6 annotated famous games (all with sourced history, no invented statistics).
- Real reference test: the Opera game (Morphy, 1858) must review to roughly 94 % white accuracy with the known brilliant moves.
- No testimonials, ratings history or player statistics exist; none may be invented.

## Product Principles

1. Training over entertainment: every screen should leave the player knowing what to do better.
2. chess.com reflexes are a feature: never make Henri relearn an interaction he already knows.
3. Honest numbers: accuracy, classifications and bot strength must be defensible, not flattering.
4. His games are his data: stored durably, reviewable later, reusable as exercises.

## Accessibility & Inclusion

Touch targets at least 44 px, visible focus, keyboard navigation of the move list, nothing overflows at 360 px, reduced motion respected.
