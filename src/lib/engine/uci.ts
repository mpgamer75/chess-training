// Moteur UCI : une seule file de recherche, quelle que soit la façon dont on parle au moteur
// (Web Worker dans le navigateur, module Node dans les tests).

/** Ce qu'il faut pour parler UCI à un moteur. */
export interface UciTransport {
  send(command: string): void;
  /** Branche l'unique écouteur de lignes de sortie. */
  listen(onLine: (line: string) => void): void;
  terminate(): void;
  /** Appelé si le moteur plante (Worker qui ne charge pas, mémoire). Facultatif. */
  onError?(cb: (message: string) => void): void;
}

/** Une ligne principale. Le score est du point de vue du camp au trait. */
export interface EngineLine {
  multipv: number;
  depth: number;
  /** Centipions, ou null si mat. */
  cp: number | null;
  /** Mat en n coups (positif : le camp au trait mate ; négatif : il est maté). */
  mate: number | null;
  /** Coups en UCI (e2e4, e7e8q). */
  pv: string[];
}

export interface SearchResult {
  best: string | null;
  lines: EngineLine[];
  depth: number;
}

export interface SearchOptions {
  depth?: number;
  movetime?: number;
  nodes?: number;
  multipv?: number;
  /** Coups joués (UCI) depuis une position : le moteur voit alors les répétitions. `fen` reste la position à chercher. */
  history?: { fen: string; moves: string[] };
  /** Force limitée (UCI_LimitStrength). null = pleine force. Stockfish accepte 1320 à 3190. */
  elo?: number | null;
  /** Skill Level 0 à 20 (ignoré si elo est donné). */
  skill?: number;
  /** Appelé à chaque nouvelle profondeur, avec les lignes triées. */
  onInfo?: (lines: EngineLine[], depth: number) => void;
  /** Une recherche interruptible est arrêtée dès qu'une autre arrive (analyse en continu). */
  interruptible?: boolean;
  /** Délai de garde en ms. Par défaut : movetime + 10 s, 10 min pour une analyse continue, 120 s sinon. Au-delà, `stop` ; sans réponse 3 s plus tard, le moteur est déclaré perdu. */
  timeout?: number;
}

/** Erreur levée quand le moteur ne répond plus : l'appelant peut en recréer un. */
export class EngineError extends Error {}

export function parseInfo(line: string): EngineLine | null {
  if (!line.startsWith('info ') || !line.includes(' pv ') || /\b(lower|upper)bound\b/.test(line)) return null;
  const tok = line.split(' ');
  const out: EngineLine = { multipv: 1, depth: 0, cp: null, mate: null, pv: [] };
  for (let i = 1; i < tok.length; i++) {
    const t = tok[i];
    if (t === 'depth') out.depth = +tok[++i];
    else if (t === 'multipv') out.multipv = +tok[++i];
    else if (t === 'score') {
      const kind = tok[++i];
      const v = +tok[++i];
      if (kind === 'cp') out.cp = v;
      else if (kind === 'mate') out.mate = v;
    } else if (t === 'pv') {
      out.pv = tok.slice(i + 1).filter(Boolean);
      break;
    }
  }
  if (out.cp === null && out.mate === null) return null;
  return out;
}

interface Job {
  fen: string;
  opts: SearchOptions;
  resolve: (r: SearchResult) => void;
  reject: (e: Error) => void;
}

export class Engine {
  private queue: Job[] = [];
  private current: (Job & { lines: Map<number, EngineLine>; depth: number; stopping: boolean; started: boolean; watchdog?: ReturnType<typeof setTimeout> }) | null = null;
  private options = new Map<string, string>();
  private readyWaiters: (() => void)[] = [];
  private uciOk: Promise<void>;
  private isDead = false;

  constructor(private transport: UciTransport) {
    let resolveUci!: () => void;
    this.uciOk = new Promise((r) => (resolveUci = r));
    transport.listen((raw) => {
      for (const line of String(raw).split('\n')) this.onLine(line.trim(), resolveUci);
    });
    transport.onError?.((msg) => this.fail(msg));
    transport.send('uci');
  }

  /** Vrai quand le moteur a planté ou ne répond plus : il faut en créer un autre. */
  get dead(): boolean {
    return this.isDead;
  }

  /** Le moteur est perdu : toutes les recherches en attente échouent, au lieu de rester bloquées. */
  private fail(message: string) {
    if (this.isDead) return;
    this.isDead = true;
    const err = new EngineError(message || 'Le moteur ne répond pas.');
    const cur = this.current;
    this.current = null;
    if (cur) {
      if (cur.watchdog) clearTimeout(cur.watchdog);
      cur.reject(err);
    }
    for (const j of this.queue.splice(0)) j.reject(err);
    try {
      this.transport.terminate();
    } catch {
      /* déjà arrêté */
    }
  }

  /** Résout quand le moteur a répondu `uciok`. */
  ready(): Promise<void> {
    return this.uciOk;
  }

  /** Lance une recherche. Les recherches passent une par une ; une recherche interruptible cède sa place. */
  search(fen: string, opts: SearchOptions = {}): Promise<SearchResult> {
    if (this.isDead) return Promise.reject(new EngineError('Moteur arrêté.'));
    return new Promise((resolve, reject) => {
      // Une analyse en continu qui attend encore dans la file n'a plus de raison d'être.
      this.queue = this.queue.filter((j) => {
        if (j.opts.interruptible) j.resolve({ best: null, lines: [], depth: 0 });
        return !j.opts.interruptible;
      });
      this.queue.push({ fen, opts, resolve, reject });
      if (this.current?.opts.interruptible) this.requestStop();
      this.pump();
    });
  }

  /** Arrête la recherche en cours (elle se termine avec ce qu'elle a trouvé). */
  stop(): void {
    this.requestStop();
  }

  /** Un `stop` envoyé avant le `go` serait perdu : on le diffère jusqu'au départ de la recherche. */
  private requestStop() {
    const cur = this.current;
    if (!cur || cur.stopping) return;
    cur.stopping = true;
    if (cur.started) this.transport.send('stop');
  }

  /** Vide la file et arrête la recherche en cours. */
  cancelAll(): void {
    for (const j of this.queue) j.resolve({ best: null, lines: [], depth: 0 });
    this.queue = [];
    this.stop();
  }

  newGame(): void {
    this.transport.send('ucinewgame');
  }

  terminate(): void {
    this.isDead = true;
    this.cancelAll();
    this.transport.terminate();
  }

  private setOption(name: string, value: string) {
    if (this.options.get(name) === value) return;
    this.options.set(name, value);
    this.transport.send(`setoption name ${name} value ${value}`);
  }

  private async pump() {
    if (this.current || !this.queue.length) return;
    const job = this.queue.shift()!;
    this.current = { ...job, lines: new Map(), depth: 0, stopping: false, started: false };
    await this.uciOk;
    const o = job.opts;
    this.setOption('MultiPV', String(Math.max(1, o.multipv ?? 1)));
    if (o.elo != null) {
      this.setOption('UCI_LimitStrength', 'true');
      this.setOption('UCI_Elo', String(Math.round(Math.min(3190, Math.max(1320, o.elo)))));
    } else {
      this.setOption('UCI_LimitStrength', 'false');
      this.setOption('Skill Level', String(o.skill ?? 20));
    }
    this.transport.send(o.history?.moves.length ? `position fen ${o.history.fen} moves ${o.history.moves.join(' ')}` : `position fen ${job.fen}`);
    const go = ['go'];
    if (o.depth) go.push('depth', String(o.depth));
    if (o.movetime) go.push('movetime', String(o.movetime));
    if (o.nodes) go.push('nodes', String(o.nodes));
    if (go.length === 1) go.push('depth', '14');
    this.transport.send(go.join(' '));
    const cur = this.current;
    if (cur) {
      cur.started = true;
      if (cur.stopping) this.transport.send('stop');
      // Garde : si le moteur ne rend pas de coup à temps, on l'arrête, puis on le déclare perdu.
      const limit = o.timeout ?? (o.movetime ? o.movetime + 10_000 : o.interruptible ? 600_000 : 120_000);
      cur.watchdog = setTimeout(() => {
        if (this.current !== cur) return;
        this.transport.send('stop');
        cur.watchdog = setTimeout(() => {
          if (this.current === cur) this.fail('Le moteur ne répond pas.');
        }, 3000);
      }, limit);
    }
  }

  private onLine(line: string, resolveUci: () => void) {
    if (!line) return;
    if (line === 'uciok') {
      resolveUci();
      return;
    }
    if (line === 'readyok') {
      this.readyWaiters.splice(0).forEach((f) => f());
      return;
    }
    const cur = this.current;
    if (!cur) return;
    const info = parseInfo(line);
    if (info) {
      const prevDepth = cur.depth;
      cur.lines.set(info.multipv, info);
      cur.depth = Math.max(cur.depth, info.depth);
      // On publie quand la ligne principale atteint une nouvelle profondeur et que toutes les lignes l'ont aussi.
      if (cur.opts.onInfo && info.multipv === Math.max(1, cur.opts.multipv ?? 1) && cur.depth >= prevDepth) {
        cur.opts.onInfo(sortedLines(cur.lines), cur.depth);
      }
      return;
    }
    if (line.startsWith('bestmove')) {
      const best = line.split(' ')[1];
      const result: SearchResult = {
        best: best && best !== '(none)' ? best : null,
        lines: sortedLines(cur.lines),
        depth: cur.depth,
      };
      this.current = null;
      if (cur.watchdog) clearTimeout(cur.watchdog);
      cur.resolve(result);
      this.pump();
    }
  }
}

function sortedLines(map: Map<number, EngineLine>): EngineLine[] {
  return [...map.values()].sort((a, b) => a.multipv - b.multipv);
}
