import { createHash, timingSafeEqual } from "node:crypto";
import type { Config, KeyConfig, Permission } from "./config.js";
import { PERMISSIONS } from "./config.js";
import { PermissionError } from "./errors.js";

function digest(token: string): Buffer {
  return createHash("sha256").update(token, "utf8").digest();
}

// Constant-time over the whole key list: hashing equalizes lengths for
// timingSafeEqual, and every key is compared so the match position does not leak.
export function findKey(config: Config, token: string): KeyConfig | null {
  const presented = digest(token);
  let match: KeyConfig | null = null;
  for (const key of config.keys) {
    if (timingSafeEqual(presented, digest(key.token))) match = key;
  }
  return match;
}

export function effectivePermissions(config: Config, key: KeyConfig, mailboxName: string): Permission[] {
  const mailbox = config.mailboxes[mailboxName];
  if (mailbox === undefined) return [];
  const merged = new Set<Permission>([...(mailbox.public ?? []), ...(key.grants?.[mailboxName] ?? [])]);
  return PERMISSIONS.filter((p) => merged.has(p));
}

// Staged uploads are not tied to a mailbox, so 'draft' on any one suffices.
export function canStageUploads(config: Config, key: KeyConfig): boolean {
  return Object.keys(config.mailboxes)
    .some((name) => effectivePermissions(config, key, name).includes("draft"));
}

export interface MailboxAccess {
  mailbox: string;
  permissions: Permission[];
  isDefault: boolean;
  address: string;
}

export function accessibleMailboxes(config: Config, key: KeyConfig): MailboxAccess[] {
  return Object.entries(config.mailboxes)
    .map(([name, mailbox]) => ({
      mailbox: name,
      permissions: effectivePermissions(config, key, name),
      isDefault: name === key.default_mailbox,
      address: mailbox.address,
    }))
    .filter((row) => row.permissions.length > 0);
}

export function requirePermission(
  config: Config,
  key: KeyConfig,
  mailboxName: string,
  permission: Permission,
): void {
  const granted = effectivePermissions(config, key, mailboxName);
  if (!granted.includes(permission)) {
    throw new PermissionError(key.name, permission, mailboxName, granted);
  }
}
