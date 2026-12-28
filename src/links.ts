import { randomBytes } from "node:crypto";

export interface Link {
  token: string;
  expiresAt: Date;
}

// The token alone authorizes whatever its target describes: callers must check
// permissions before put, and must never log the token.
// Deliberate simplification: in-memory only, so links die on restart; the
// upgrade path is a persistent store behind the same interface.
export class LinkStore<Target> {
  private readonly entries = new Map<string, { target: Target; expiresAtMs: number }>();

  constructor(private readonly ttlMs: number) {}

  private prune(nowMs: number): void {
    for (const [token, entry] of this.entries) {
      if (entry.expiresAtMs <= nowMs) this.entries.delete(token);
    }
  }

  put(target: Target, nowMs: number): Link {
    this.prune(nowMs);
    const token = randomBytes(32).toString("hex");
    const expiresAtMs = nowMs + this.ttlMs;
    this.entries.set(token, { target, expiresAtMs });
    return { token, expiresAt: new Date(expiresAtMs) };
  }

  get(token: string, nowMs: number): Target | null {
    this.prune(nowMs);
    return this.entries.get(token)?.target ?? null;
  }

  revoke(token: string): void {
    this.entries.delete(token);
  }
}
