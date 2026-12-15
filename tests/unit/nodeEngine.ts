// Adaptateur Node : Stockfish 19 lite single, le même binaire que dans le navigateur.
import { createRequire } from 'node:module';
import { Engine, type UciTransport } from '@/lib/engine/uci';

const require = createRequire(import.meta.url);

export function nodeEngine(): Engine {
  let listener: (l: string) => void = () => {};
  const sf = require('stockfish')('lite-single', (line: string) => listener(line));
  const transport: UciTransport = {
    send: (c) => sf.processCommand(c),
    listen: (cb) => { listener = cb; },
    terminate: () => sf.terminate?.(),
  };
  return new Engine(transport);
}
