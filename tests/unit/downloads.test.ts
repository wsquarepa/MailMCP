import { describe, expect, it } from "vitest";
import { DOWNLOAD_TTL_MS, DownloadStore } from "../../src/downloads.js";

const T0 = 1_754_500_000_000;
const TARGET = { keyName: "alpha", mailbox: "hermes", messageId: "INBOX:1", index: 0 };

describe("DownloadStore", () => {
  it("resolves a token to its attachment repeatedly until expiry", () => {
    const store = new DownloadStore();
    const link = store.put(TARGET, T0);
    expect(link.expiresAt.getTime()).toBe(T0 + DOWNLOAD_TTL_MS);
    expect(store.get(link.token, T0 + 1)).toEqual(TARGET);
    expect(store.get(link.token, T0 + DOWNLOAD_TTL_MS - 1)).toEqual(TARGET);
    expect(store.get(link.token, T0 + DOWNLOAD_TTL_MS)).toBeNull();
  });
});
