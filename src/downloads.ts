import { randomBytes } from "node:crypto";

export const DOWNLOAD_TTL_MS = 30 * 60 * 1000;

const MIME_TYPE = /^[A-Za-z0-9!#$&^_.+-]+\/[A-Za-z0-9!#$&^_.+-]+$/;

// Filename and MIME type are chosen by the email's sender, so neither may
// reach a response header unencoded or unchecked.
export function fileHeaders(filename: string, mimeType: string): Record<string, string> {
  const asciiName = filename.replace(/[^\x20-\x7e]|["\\%]/g, "_");
  // encodeURIComponent throws on lone surrogates, which a UTF-8 round trip replaces.
  const encodedName = encodeURIComponent(Buffer.from(filename, "utf8").toString("utf8"))
    .replace(/['()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
  return {
    "content-type": MIME_TYPE.test(mimeType) ? mimeType : "application/octet-stream",
    "content-disposition": `attachment; filename="${asciiName}"; filename*=UTF-8''${encodedName}`,
    "x-content-type-options": "nosniff",
  };
}

export interface DownloadTarget {
  keyName: string;
  mailbox: string;
  messageId: string;
  index: number;
}

export interface DownloadLink {
  token: string;
  expiresAt: Date;
}

// The token alone authorizes the download: callers must check read permission
// before put, and must never log the token. Entries hold references, not bytes.
// Deliberate simplification: in-memory only, so links die on restart; the
// upgrade path is a persistent store behind the same put/get interface.
export class DownloadStore {
  private readonly entries = new Map<string, { target: DownloadTarget; expiresAtMs: number }>();

  private prune(nowMs: number): void {
    for (const [token, entry] of this.entries) {
      if (entry.expiresAtMs <= nowMs) this.entries.delete(token);
    }
  }

  put(target: DownloadTarget, nowMs: number): DownloadLink {
    this.prune(nowMs);
    const token = randomBytes(32).toString("hex");
    const expiresAtMs = nowMs + DOWNLOAD_TTL_MS;
    this.entries.set(token, { target, expiresAtMs });
    return { token, expiresAt: new Date(expiresAtMs) };
  }

  get(token: string, nowMs: number): DownloadTarget | null {
    this.prune(nowMs);
    return this.entries.get(token)?.target ?? null;
  }
}
