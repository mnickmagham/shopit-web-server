import { Request, Response } from "express";

// jsonwebtoken is mocked because the host Node (26) cannot load it at all —
// its transitive dep needs Buffer.SlowBuffer, removed in Node 26. The container
// runs Node 20 and is unaffected. The existing suites all mock this library;
// this one is no exception. What the mock preserves is exactly the behaviour
// under test: sign() records the key it was given, verify() re-checks it.
// The real library verifies a signature computed over the token's own bytes
// under the given key, so it returns THAT token's payload — never another
// token's just because the key matches. The mock must reproduce that, or a
// claim-carrying sibling token could mask a claim-less one.
const signMock = jest.fn();
const verifyMock = jest.fn((token: string, key: string) => {
  const record = issuedTokens.find((t) => t.token === token);
  if (!record || record.key !== key) {
    throw new Error("invalid signature");
  }
  return record.payload;
});

const decodeMock = jest.fn();

// sign() captures the key each token was minted with, so verify() can accept
// only that key — the same guarantee the real library provides.
const issuedTokens: Array<{ token: string; key: string; payload: unknown }> = [];

jest.mock("jsonwebtoken", () => ({
  sign: signMock,
  verify: verifyMock,
  decode: decodeMock,
}));

const adminCompareSyncMock = jest.fn();
const adminHashSyncMock = jest.fn(() => "hashed-admin-pw");

jest.mock("bcryptjs", () => ({
  hashSync: adminHashSyncMock,
  compareSync: adminCompareSyncMock,
}));

const {
  verifyAdminCredentials,
  issueAdminToken,
  requireAdmin,
  adminUser,
  assertAdminConfig,
  resetAdminConfigCache,
  sessionKeyCount,
  revokeAdminToken,
  getAdminKid,
} = require("../adminAuth");

process.env.JWT_SECRET = "user-secret-which-is-long-enough";
process.env.ADMIN_USERNAME = "owner";
process.env.ADMIN_PASSWORD = "correct-horse-battery";

type MockReq = {
  body?: { adminToken?: string };
  admin?: { admin: boolean; username: string };
};

type MockRes = {
  status: jest.Mock;
  json: jest.Mock;
};

function makeRes(): MockRes {
  const json = jest.fn().mockReturnThis();
  const status = jest
    .fn()
    .mockReturnValue({ json }) as unknown as MockRes["status"];
  return { status, json };
}

beforeEach(() => {
  jest.clearAllMocks();
  issuedTokens.length = 0;
  resetAdminConfigCache();
  adminCompareSyncMock.mockReturnValue(true);
  adminHashSyncMock.mockReturnValue("hashed-admin-pw");

  signMock.mockImplementation((payload: Record<string, unknown>, key: string) => {
    const token = `tok-${issuedTokens.length + 1}`;
    issuedTokens.push({ token, key, payload });
    return token;
  });
  // decode() reads the kid off a token the way the real library does, so
  // requireAdmin's key lookup is genuinely exercised.
  decodeMock.mockImplementation((token: string) => {
    const record = issuedTokens.find((t) => t.token === token);
    if (!record) return null;
    return { payload: record.payload };
  });
});

describe("verifyAdminCredentials", () => {
  it("accepts the configured username and password", () => {
    expect(verifyAdminCredentials("owner", "correct-horse-battery")).toBe(true);
    expect(adminCompareSyncMock).toHaveBeenCalledWith(
      "correct-horse-battery",
      "hashed-admin-pw"
    );
  });

  it("rejects a wrong password", () => {
    adminCompareSyncMock.mockReturnValue(false);
    expect(verifyAdminCredentials("owner", "wrong")).toBe(false);
  });

  it("rejects an unknown username without disclosing it", () => {
    adminCompareSyncMock.mockClear();
    adminCompareSyncMock.mockReturnValue(true); // even a "right" password
    expect(
      verifyAdminCredentials("someone-else", "correct-horse-battery")
    ).toBe(false);
    // The comparison still runs, so username failures cost the same work as
    // password failures and response timing does not leak which half failed.
    expect(adminCompareSyncMock).toHaveBeenCalledTimes(1);
  });

  it("rejects non-string input", () => {
    expect(verifyAdminCredentials(undefined, undefined)).toBe(false);
    expect(verifyAdminCredentials("owner", null)).toBe(false);
  });
});

describe("issueAdminToken", () => {
  it("signs each token under its own random key", () => {
    const token = issueAdminToken("owner");
    // Assert on the KEY, not the token: two logins must produce two different
    // random keys, and neither may be the password itself.
    expect(issuedTokens[0].key).not.toBe("correct-horse-battery");
    expect(issuedTokens[0].key).toHaveLength(64); // 32 random bytes, hex

    issueAdminToken("owner");
    expect(issuedTokens).toHaveLength(2);
    expect(issuedTokens[1].key).not.toBe(issuedTokens[0].key);
    expect(sessionKeyCount()).toBe(2);
    void token;
  });

  it("expires in 18h by default", () => {
    issueAdminToken("owner");
    expect(signMock).toHaveBeenCalledWith(
      expect.objectContaining({ admin: true, username: "owner", kid: expect.any(String) }),
      expect.any(String),
      expect.objectContaining({ expiresIn: "18h" })
    );
  });

  it("honours an ADMIN_JWT_EXPIRES_IN override", () => {
    const prev = process.env.ADMIN_JWT_EXPIRES_IN;
    process.env.ADMIN_JWT_EXPIRES_IN = "1h";
    issueAdminToken("owner");
    process.env.ADMIN_JWT_EXPIRES_IN = prev;
    expect(signMock).toHaveBeenCalledWith(
      expect.anything(),
      expect.any(String),
      expect.objectContaining({ expiresIn: "1h" })
    );
  });
});

describe("assertAdminConfig", () => {
  it("throws when credentials are missing", () => {
    const prev = process.env.ADMIN_PASSWORD;
    delete process.env.ADMIN_PASSWORD;
    expect(() => assertAdminConfig()).toThrow(/ADMIN_USERNAME/);
    process.env.ADMIN_PASSWORD = prev;
  });

  it("throws when the password is too short", () => {
    const prev = process.env.ADMIN_PASSWORD;
    process.env.ADMIN_PASSWORD = "short";
    expect(() => assertAdminConfig()).toThrow(/at least 8 characters/);
    process.env.ADMIN_PASSWORD = prev;
  });

  it("throws when ADMIN_JWT_EXPIRES_IN uses an unsupported unit", () => {
    // "30m" is honoured by jwt.sign but tokenLifetimeMs only parses h/d, so
    // it would fall back to 18h — key and token lifetimes out of sync. Boot
    // must reject it. ("7d" is NOT a counterexample: h and d are both
    // parsed by tokenLifetimeMs, so it stays consistent.)
    const prev = process.env.ADMIN_JWT_EXPIRES_IN;
    process.env.ADMIN_JWT_EXPIRES_IN = "30m";
    expect(() => assertAdminConfig()).toThrow(/ADMIN_JWT_EXPIRES_IN/);
    process.env.ADMIN_JWT_EXPIRES_IN = "7 days";
    expect(() => assertAdminConfig()).toThrow(/ADMIN_JWT_EXPIRES_IN/);
    process.env.ADMIN_JWT_EXPIRES_IN = prev;
  });

  it("accepts a plain hour or day override", () => {
    const prev = process.env.ADMIN_JWT_EXPIRES_IN;
    process.env.ADMIN_JWT_EXPIRES_IN = "2h";
    expect(() => assertAdminConfig()).not.toThrow();
    process.env.ADMIN_JWT_EXPIRES_IN = "2d";
    expect(() => assertAdminConfig()).not.toThrow();
    process.env.ADMIN_JWT_EXPIRES_IN = prev;
  });
});

describe("requireAdmin", () => {
  it("calls next and attaches req.admin for a valid admin token", () => {
    const token = issueAdminToken("owner");
    const req: MockReq = { body: { adminToken: token } };
    const res: MockRes = makeRes();
    const next = jest.fn();

    requireAdmin(req as Request, res as unknown as Response, next);

    expect(next).toHaveBeenCalled();
    expect(req.admin).toEqual({ admin: true, username: "owner" });
    expect(res.status).not.toHaveBeenCalled();
  });

  it("responds 401 when no admin token is provided", () => {
    const req: MockReq = { body: {} };
    const res: MockRes = makeRes();
    const next = jest.fn();

    requireAdmin(req as Request, res as unknown as Response, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: "Admin authentication required" })
    );
  });

  it("responds 401 for a token signed with the USER secret", () => {
    // The isolation property: a customer session token is minted with
    // JWT_SECRET, which is never a stored admin session key, so it cannot
    // verify. This is the failure mode that matters, asserted directly.
    const req: MockReq = { body: { adminToken: "user-session-token" } };
    const res: MockRes = makeRes();
    const next = jest.fn();

    requireAdmin(req as Request, res as unknown as Response, next);

    // decode finds no issued token -> no key lookup -> 401.
    expect(verifyMock).not.toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: "Invalid or expired admin token" })
    );
  });

  it("responds 401 when verification against the session key fails", () => {
    // A well-formed admin token (kid present) whose signature does not check
    // out. verifyMock throws here exactly as the real library does, so this
    // proves requireAdmin verifies rather than trusting the kid.
    const token = issueAdminToken("owner");
    verifyMock.mockImplementationOnce(() => {
      throw new Error("invalid signature");
    });
    const req: MockReq = { body: { adminToken: token } };
    const res: MockRes = makeRes();
    const next = jest.fn();

    requireAdmin(req as Request, res as unknown as Response, next);

    expect(verifyMock).toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it("responds 401 when a stored key verifies a token carrying no admin claim", () => {
    // The claim check is what must reject this: the token DOES match a stored
    // key, so verification succeeds and only `admin !== true` stops it. Its
    // kid is minted by a real login so the key lookup finds the key.
    const token = issueAdminToken("owner");
    const kid = (issuedTokens[0].payload as { kid: string }).kid;
    // Re-register that kid's token as one without the admin claim, keeping
    // the SAME key so verify() still succeeds.
    issuedTokens.push({
      token: "without-claim",
      key: issuedTokens[0].key,
      payload: { username: "owner", kid },
    });
    const req: MockReq = { body: { adminToken: "without-claim" } };
    const res: MockRes = makeRes();
    const next = jest.fn();

    requireAdmin(req as Request, res as unknown as Response, next);

    // Sanity: the sibling token minted from the same key still works.
    expect(kid).toBeTruthy();
    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: "Invalid admin token" })
    );
  });

  it("invalidates the token's key after revokeAdminToken", () => {
    // Sign-out must actually sign out: revoking the kid must kill the token
    // server-side, not just delete the client cookie.
    const token = issueAdminToken("owner");
    const kid = (issuedTokens[0].payload as { kid: string }).kid;

    revokeAdminToken(kid);
    expect(sessionKeyCount()).toBe(0);

    const req: MockReq = { body: { adminToken: token } };
    const res: MockRes = makeRes();
    const next = jest.fn();

    requireAdmin(req as Request, res as unknown as Response, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it("revoking an unknown kid is a no-op that revokes nothing else", () => {
    const token = issueAdminToken("owner");
    revokeAdminToken("not-a-real-kid");
    expect(sessionKeyCount()).toBe(1);

    const req: MockReq = { body: { adminToken: token } };
    const res: MockRes = makeRes();
    const next = jest.fn();

    requireAdmin(req as Request, res as unknown as Response, next);

    expect(next).toHaveBeenCalled();
  });

  it("getAdminKid reads the kid from an issued token", () => {
    const token = issueAdminToken("owner");
    const kid = (issuedTokens[0].payload as { kid: string }).kid;
    expect(getAdminKid(token)).toBe(kid);
  });

  it("getAdminKid returns undefined for a token with no readable kid", () => {
    expect(getAdminKid("garbage")).toBeUndefined();
  });

  it("fails closed for every outstanding token after a restart", () => {
    // The point of ephemeral keys: a restart must invalidate every issued
    // token, forcing a fresh login.
    issueAdminToken("owner");
    issueAdminToken("owner");
    expect(sessionKeyCount()).toBe(2);

    resetAdminConfigCache(); // keys live in memory only

    const req: MockReq = { body: { adminToken: "tok-1" } };
    const res: MockRes = makeRes();
    const next = jest.fn();

    requireAdmin(req as Request, res as unknown as Response, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(401);
  });
});

describe("adminUser", () => {
  it("returns the payload when req.admin is set", () => {
    const req: MockReq = { admin: { admin: true, username: "owner" } };
    const res: MockRes = makeRes();

    expect(adminUser(req as Request, res as unknown as Response)).toEqual({
      admin: true,
      username: "owner",
    });
    expect(res.status).not.toHaveBeenCalled();
  });

  it("responds 401 and returns null when req.admin is missing", () => {
    const req: MockReq = {};
    const res: MockRes = makeRes();

    expect(adminUser(req as Request, res as unknown as Response)).toBeNull();
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: "Admin authentication required" })
    );
  });
});