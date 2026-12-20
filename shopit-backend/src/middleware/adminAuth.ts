import { Request, Response, NextFunction } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";

// Admin authentication is deliberately a separate namespace from user
// authentication:
//   - credentials come from ADMIN_USERNAME / ADMIN_PASSWORD in the env
//   - each admin login mints a NEW random signing key, held in memory
// A key is a random 256-bit value created at login time, not derived from the
// password and not read from env. Anyone holding an issued token can exercise
// it until it expires (18h) or the process restarts, at which point every key
// is gone and the admin must log in again. Because the keys never touch env,
// ADMIN_PASSWORD's length only gates the login itself (rate-limited), not
// offline attacks on a leaked token.
//
// Consequence to know about: keys live in one process' memory. Multiple
// instances behind a load balancer do not share them, so a token minted on one
// instance is rejected on another. Single-process deployments (docker compose
// here, node server.js) are the supported shape.

export interface AdminTokenPayload {
  admin: true;
  username: string;
  kid: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      admin?: Omit<AdminTokenPayload, "kid">;
    }
  }
}

// A single admin session key. `key` signs exactly the tokens minted for that
// one login; `expiresAt` mirrors the token's own expiry so the store never
// outlives the tokens it can still validate.
interface AdminSessionKey {
  key: string;
  createdAt: number;
  expiresAt: number;
}

const sessionKeys = new Map<string, AdminSessionKey>();

// Bound the store: an admin signing in from several machines in a day should
// not grow it without limit. Oldest entries are evicted first once this many
// live keys exist.
const MAX_SESSION_KEYS = 16;

// Floor on ADMIN_PASSWORD length. This is not about the signing key (that is
// random); it is about the login endpoint itself — a 3-character password
// turns the rate limit from "slow bruise" into "speed bump".
const MIN_PASSWORD_LENGTH = 8;

const DEFAULT_TOKEN_LIFETIME = "18h";

let cachedPasswordHash: string | null = null;

function getPasswordHash(): string {
  // Cached across the process: hashing per comparison would make credential
  // checking a CPU cost attacker-controlled requests can amplify.
  if (!cachedPasswordHash) {
    cachedPasswordHash = bcrypt.hashSync(
      process.env.ADMIN_PASSWORD as string,
      10
    );
  }
  return cachedPasswordHash;
}

// Fails fast at boot when the admin credentials are missing or too weak.
// There is no admin secret env key any more, so there is nothing to compare
// against JWT_SECRET — the namespaces cannot collide by construction now.
export function assertAdminConfig(): void {
  if (!process.env.ADMIN_USERNAME || !process.env.ADMIN_PASSWORD) {
    throw new Error("ADMIN_USERNAME and ADMIN_PASSWORD must be configured");
  }
  if (process.env.ADMIN_PASSWORD.length < MIN_PASSWORD_LENGTH) {
    throw new Error(
      `ADMIN_PASSWORD must be at least ${MIN_PASSWORD_LENGTH} characters`
    );
  }
  // The lifetime must use a unit tokenLifetimeMs can parse: a spelling the
  // ms library accepts but tokenLifetimeMs does not (e.g. "30m", "7 days")
  // would be honoured by jwt.sign while the key store falls back to 18h.
  const lifetime = process.env.ADMIN_JWT_EXPIRES_IN;
  if (lifetime && !/^\d+[hd]$/.test(lifetime)) {
    throw new Error(
      "ADMIN_JWT_EXPIRES_IN must be a number followed by h or d (e.g. 18h, 2d)"
    );
  }
}

// Resets cached state so tests can exercise different ADMIN_PASSWORD values
// and start from an empty key store.
export function resetAdminConfigCache(): void {
  cachedPasswordHash = null;
  sessionKeys.clear();
}

// Drops keys whose tokens have expired and, if still over budget, the oldest
// survivors. Called before every mint so the store stays bounded without a
// timer.
function pruneSessionKeys(now: number): void {
  for (const [kid, entry] of sessionKeys) {
    if (entry.expiresAt <= now) {
      sessionKeys.delete(kid);
    }
  }
  while (sessionKeys.size >= MAX_SESSION_KEYS) {
    const oldest = sessionKeys.keys().next();
    if (oldest.done) return;
    sessionKeys.delete(oldest.value);
  }
}

// How many keys are currently usable — used by tests to assert minting and
// expiry behaviour without reaching into the map.
export function sessionKeyCount(): number {
  return sessionKeys.size;
}

// Destroys the key for one session so its token stops verifying server-side.
// Called by the sign-out endpoint: deleting the client cookie alone leaves
// the token usable for anyone who copied it.
export function revokeAdminToken(kid: string): void {
  sessionKeys.delete(kid);
}

// Narrow read seam for middleware that must verify an admin token without
// going through requireAdmin (the dual-auth ticket middleware). Returns the
// key entry or undefined — the key map itself never leaves this module.
export function getAdminSessionKey(
  kid: string
): { key: string; createdAt: number; expiresAt: number } | undefined {
  return sessionKeys.get(kid);
}

// Reads the kid off a token WITHOUT verifying it. Only ever called on a token
// requireAdmin has already verified (sign-out), so no trust is placed in the
// payload here. Returns undefined for malformed input — callers must treat
// that as "nothing to revoke", not as an error.
export function getAdminKid(token: unknown): string | undefined {
  try {
    const decoded = jwt.decode(token as string, { complete: true });
    return decoded && typeof decoded === "object" && "payload" in decoded
      ? (decoded.payload as Partial<AdminTokenPayload>).kid
      : undefined;
  } catch {
    return undefined;
  }
}

// Mints a fresh signing key and returns the token signed with it. The `kid`
// travels inside the token so requireAdmin can pick the one key that verifies
// it, instead of trying every key in the store.
export function issueAdminToken(username: string): string {
  pruneSessionKeys(Date.now());
  const kid = crypto.randomUUID();
  const key = crypto.randomBytes(32).toString("hex");
  // Read at call time, never cached at module load: a captured constant would
  // freeze whatever the env happened to hold when this module was first
  // imported, which is both untestable and wrong for any runtime override.
  const expiresIn = process.env.ADMIN_JWT_EXPIRES_IN || DEFAULT_TOKEN_LIFETIME;
  sessionKeys.set(kid, {
    key,
    createdAt: Date.now(),
    expiresAt: Date.now() + tokenLifetimeMs(),
  });
  return jwt.sign(
    { admin: true, username, kid },
    key,
    { expiresIn } as jwt.SignOptions
  );
}

// Parses the lifetime into milliseconds for the key's own expiry, so a key
// outlives neither the tokens it minted nor the store it lives in. Only the
// two spellings the default and a plain hour/day override need.
function tokenLifetimeMs(): number {
  const raw = process.env.ADMIN_JWT_EXPIRES_IN || DEFAULT_TOKEN_LIFETIME;
  const match = /^(\d+)([hd])$/.exec(raw);
  if (match) {
    const n = Number(match[1]);
    return match[2] === "h" ? n * 3_600_000 : n * 86_400_000;
  }
  return 18 * 3_600_000;
}

// Constant-time-ish comparison using bcrypt against the cached hash. Both
// failures (unknown username, wrong password) produce the same 400 response so
// the endpoint never reveals which half was wrong.
export function verifyAdminCredentials(
  username: unknown,
  password: unknown
): boolean {
  if (typeof username !== "string" || typeof password !== "string") {
    return false;
  }
  if (username !== process.env.ADMIN_USERNAME) {
    // Still spend the comparison so a missing username and a wrong password
    // cost the same work to produce.
    bcrypt.compareSync(password, getPasswordHash());
    return false;
  }
  return bcrypt.compareSync(password, getPasswordHash());
}

// Verifies `adminToken` in the request body against the single session key it
// was minted with. Symmetric to requireAuth: verifies, attaches req.admin, and
// responds 401 directly on any failure. Stands alone from requireAuth and never
// reads req.body.jwt, so a user token can neither satisfy nor bypass it.
// A token whose key no longer exists — because the process restarted, or the
// key was pruned — fails closed here: the admin logs in again.
export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const token = req.body?.adminToken;
  if (!token || typeof token !== "string") {
    return res.status(401).json({ message: "Admin authentication required" });
  }
  let kid: string | undefined;
  try {
    const decoded = jwt.decode(token, { complete: true });
    kid =
      decoded && typeof decoded === "object" && "payload" in decoded
        ? (decoded.payload as Partial<AdminTokenPayload>).kid
        : undefined;
  } catch {
    kid = undefined;
  }
  const entry = typeof kid === "string" ? sessionKeys.get(kid) : undefined;
  if (!entry) {
    // Unknown key: forged token, stale session after a restart, or a token
    // minted by another process.
    return res.status(401).json({ message: "Invalid or expired admin token" });
  }
  try {
    const payload = jwt.verify(token, entry.key) as AdminTokenPayload;
    if (payload.admin !== true) {
      return res.status(401).json({ message: "Invalid admin token" });
    }
    // Surface only the claim, never the kid, to handlers.
    req.admin = { admin: true, username: payload.username };
    return next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired admin token" });
  }
}

// Returns the verified admin payload attached by requireAdmin, or responds 401
// and returns null. Same fail-closed contract as authUser(): use this instead
// of `req.admin!` so a handler mounted without requireAdmin cannot run.
export function adminUser(
  req: Request,
  res: Response
): Omit<AdminTokenPayload, "kid"> | null {
  if (!req.admin) {
    res.status(401).json({ message: "Admin authentication required" });
    return null;
  }
  return req.admin;
}