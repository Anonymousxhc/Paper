import WebSocket from 'ws';
import type Redis from 'ioredis';
import type { Tick } from '@akatsukix/shared';

/**
 * Subscribes to live ticks from Fyers and publishes them to Redis.
 *
 * The concrete Fyers WebSocket protocol (data-socket v3) sends binary
 * frames. Rather than embed the (long) binary parsing here, we rely on
 * Fyers' official JSON-over-WS test endpoint for the scaffold. In
 * production, replace `connect()` with the binary Fyers client. The
 * contract with the rest of the system is stable: whenever a tick is
 * received, call `publishTick(tick)`.
 *
 * When Fyers credentials are not configured, the worker falls back to a
 * synthetic price simulator so the rest of the system stays exercised.
 */
export class FyersSocket {
  private ws: WebSocket | null = null;
  private readonly subscribed = new Set<string>();
  private simInterval: NodeJS.Timeout | null = null;

  constructor(
    private readonly redis: Redis,
    private readonly getCreds: () => Promise<{ appId: string; accessToken: string } | null>,
  ) {}

  async start(initialSymbols: string[]) {
    for (const s of initialSymbols) this.subscribed.add(s);
    const creds = await this.getCreds();
    if (!creds) {
      console.warn('[tick] No Fyers credentials. Starting price simulator.');
      this.startSimulator();
      return;
    }
    await this.connect(creds);
  }

  private async connect(creds: { appId: string; accessToken: string }) {
    // NOTE: Replace this with the Fyers v3 data-socket endpoint + binary
    // subscription payload in production.  The scaffold handles JSON frames
    // only and serves as a working placeholder.
    const url = `wss://api-t1.fyers.in/data-socket/v3?access_token=${creds.appId}:${creds.accessToken}`;
    this.ws = new WebSocket(url);

    this.ws.on('open', () => {
      console.log('[tick] Connected to Fyers data socket.');
      this.sendSubscribe();
    });

    this.ws.on('message', (buf: WebSocket.RawData) => {
      try {
        // Best-effort: if the frame is JSON, try to parse; otherwise rely on
        // the production binary parser (not included here).
        const txt = buf.toString('utf8');
        if (txt.startsWith('{')) {
          const msg = JSON.parse(txt) as Record<string, unknown>;
          if (msg.ltp && msg.symbol) {
            this.publishTick({
              symbol: String(msg.symbol),
              ltp: Number(msg.ltp),
              ch: Number(msg.ch ?? 0),
              chp: Number(msg.chp ?? 0),
              vol: msg.vol !== undefined ? Number(msg.vol) : undefined,
              ts: Date.now(),
            });
          }
        }
      } catch (err) {
        console.warn('[tick] Bad frame', err);
      }
    });

    this.ws.on('close', () => {
      console.warn('[tick] Fyers socket closed. Reconnecting in 5 s.');
      setTimeout(() => void this.connect(creds), 5000);
    });

    this.ws.on('error', (err) => console.error('[tick] WS error', err));
  }

  private sendSubscribe() {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    // Fyers expects a specific binary subscribe frame. Placeholder JSON:
    this.ws.send(
      JSON.stringify({
        T: 'SUB_L1',
        symbols: Array.from(this.subscribed),
      }),
    );
  }

  subscribe(symbols: string[]) {
    let changed = false;
    for (const s of symbols) if (!this.subscribed.has(s)) (this.subscribed.add(s), (changed = true));
    if (changed) this.sendSubscribe();
  }

  async publishTick(tick: Tick) {
    await this.redis.set(`tick:${tick.symbol}`, JSON.stringify(tick), 'EX', 60);
    await this.redis.publish(`tick:${tick.symbol}`, JSON.stringify(tick));
  }

  /** Synthetic random-walk price generator per subscribed symbol. */
  private startSimulator() {
    const prices = new Map<string, number>();
    const seed = (s: string) => {
      if (s.includes('NIFTY')) return 23000 + Math.random() * 500;
      if (s.includes('BANK')) return 50000 + Math.random() * 800;
      if (s.includes('RELIANCE')) return 2800 + Math.random() * 50;
      if (s.includes('TCS')) return 4100 + Math.random() * 50;
      if (s.includes('HDFC')) return 1600 + Math.random() * 30;
      if (s.includes('INFY')) return 1800 + Math.random() * 30;
      if (s.includes('CRUDE')) return 6800 + Math.random() * 40;
      if (s.includes('GOLD')) return 75000 + Math.random() * 300;
      return 1000 + Math.random() * 100;
    };

    this.simInterval = setInterval(() => {
      for (const s of this.subscribed) {
        if (!prices.has(s)) prices.set(s, seed(s));
        const prev = prices.get(s)!;
        const drift = (Math.random() - 0.5) * prev * 0.001; // +/-0.1%
        const next = Math.max(0.05, prev + drift);
        prices.set(s, next);
        const open = seed(s); // rough "open"
        const chg = next - open;
        const tick: Tick = {
          symbol: s,
          ltp: Number(next.toFixed(2)),
          ch: Number(chg.toFixed(2)),
          chp: Number(((chg / open) * 100).toFixed(2)),
          vol: Math.floor(Math.random() * 1_000_000),
          ts: Date.now(),
        };
        void this.publishTick(tick);
      }
    }, 1000);
  }

  stop() {
    if (this.simInterval) clearInterval(this.simInterval);
    this.ws?.close();
  }
}
