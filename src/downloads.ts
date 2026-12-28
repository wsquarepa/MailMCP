import { LinkStore } from "./links.js";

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

// Targets are references, not bytes: the attachment is fetched per download.
export class DownloadStore extends LinkStore<DownloadTarget> {
  constructor() {
    super(DOWNLOAD_TTL_MS);
  }
}
