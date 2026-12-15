'use client';
// Adaptateur navigateur : Stockfish 19 lite (NNUE, un seul thread) dans un Web Worker servi par la même origine.
import { Engine, type UciTransport } from './uci';

export const ENGINE_NAME = 'Stockfish 19';
const WORKER_URL = '/engine/stockfish-19-lite-single.js';

let shared: Engine | null = null;
let analysisEngine: Engine | null = null;

function workerTransport(): UciTransport {
  const w = new Worker(WORKER_URL);
  return {
    send: (c) => w.postMessage(c),
    listen: (cb) => {
      w.onmessage = (e: MessageEvent) => cb(typeof e.data === 'string' ? e.data : String(e.data));
    },
    terminate: () => w.terminate(),
  };
}

/** Moteur qui joue les coups des bots et du coach. */
export function getEngine(): Engine {
  if (!shared) shared = new Engine(workerTransport());
  return shared;
}

/** Deuxième moteur, réservé à l'analyse longue (revue, barre d'évaluation), pour ne pas retarder les bots. */
export function getAnalysisEngine(): Engine {
  if (!analysisEngine) analysisEngine = new Engine(workerTransport());
  return analysisEngine;
}
