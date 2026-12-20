import { Request, Response, NextFunction } from "express";
import {
  requireOneOfAuth,
  actorOf,
  Actor,
} from "../dualAuth";

// The ticket endpoints serve two audiences with different credentials: a
// customer's `jwt` body token and an admin's `adminToken`. This middleware
// accepts either and normalises to req.actor.
//
// jsonwebtoken is mocked repo-style (the host Node cannot load the real
// module — buffer-equal-constant-time touches a removed Buffer API). The mock
// is a real HS256 implementation over crypto.createHmac, so the middleware's
// decode → key lookup → verify → claim-check path is exercised end to end;
// only the crypto primitive is stood in for.

const crypto = require("crypto") as typeof import("crypto");

const b64u = (input: Buffer | string): string =>
  Buffer.from(input).toString("base64url");

const hmac = (key: string, data: string): string =>
  crypto.createHmac("sha256", key).update(data).digest("base64url");

jest.mock("jsonwebtoken", () => {
  const b64uFn = (input: Buffer | string): string =>
    Buffer.from(input).toString("base64url");
  const hmacFn = (key: string, data: string): string =>
    require("crypto")
      .createHmac("sha256", key)
      .update(data)
      .digest("base64url");
  const signFn = (
    payload: object,
    secret: string,
    opts?: { expiresIn?: string }
  ): string => {
    const header = b64uFn(JSON.stringify({ alg: "HS256", typ: "JWT" }));
    const body = JSON.parse(JSON.stringify(payload));
    const seconds = opts?.expiresIn?.endsWith("h")
      ? parseInt(opts.expiresIn, 10) * 3600
      : 3600;
    body.iat = Math.floor(Date.now() / 1000);
    body.exp = body.iat + seconds;
    const data = `${header}.${b64uFn(JSON.stringify(body))}`;
    return `${data}.${hmacFn(secret, data)}`;
  };
  const decodeFn = (
    token: string,
    opts?: { complete?: boolean }
  ): unknown => {
    const parts = String(token).split(".");
    if (parts.length !== 3) return null;
    try {
      const payload = JSON.parse(
        Buffer.from(parts[1], "base64url").toString("utf8")
      );
      return opts?.complete ? { header: {}, payload } : payload;
    } catch {
      return null;
    }
  };
  const verifyFn = (token: string, secret: string): object => {
    const parts = String(token).split(".");
    if (parts.length !== 3) throw new Error("malformed token");
    const data = `${parts[0]}.${parts[1]}`;
    const expected = hmacFn(secret, data);
    if (parts[2] !== expected) throw new Error("signature mismatch");
    const payload = JSON.parse(
      Buffer.from(parts[1], "base64url").toString("utf8")
    );
    if (typeof payload.exp === "number" && payload.exp * 1000 < Date.now()) {
      throw new Error("expired");
    }
    return payload;
  };
  return { sign: signFn, verify: verifyFn, decode: decodeFn };
});

import {
  issueAdminToken,
  resetAdminConfigCache,
  revokeAdminToken,
  getAdminKid,
} from "../adminAuth";
import { signSessionToken } from "../auth";

type MockRes = {
  status: jest.Mock;
  json: jest.Mock;
};

function makeRes(): MockRes {
  const json = jest.fn().mockReturnThis();
  const status = jest.fn().mockReturnValue({ json }) as unknown as MockRes["status"];
  return { status, json };
}

function makeReq(body: unknown) {
  return { body } as unknown as Request;
}

// The env must exist before the real jwt functions in auth.ts/adminAuth.ts
// read it at call time; jest hoists imports above top-level statements, so
// this lives in a hook instead.
beforeAll(() => {
  process.env.JWT_SECRET = "test-secret";
  process.env.JWT_EXPIRES_IN = "1h";
  process.env.ADMIN_USERNAME = "admin";
  process.env.ADMIN_PASSWORD = "test-password-123";
});

beforeEach(() => {
  resetAdminConfigCache();
});

describe("requireOneOfAuth", () => {
  it("attaches a user actor and calls next for a valid jwt", () => {
    const token = signSessionToken({ userId: "u1", email: "a@b.c" });
    const req = makeReq({ jwt: token });
    const res = makeRes();
    const next = jest.fn() as unknown as NextFunction;

    requireOneOfAuth(req, res as unknown as Response, next);

    expect(next).toHaveBeenCalled();
    expect((req as { actor?: Actor }).actor).toEqual({
      role: "user",
      id: "u1",
      name: "a@b.c",
    });
    expect(res.status).not.toHaveBeenCalled();
  });

  it("attaches an admin actor and calls next for a valid adminToken", () => {
    const token = issueAdminToken("admin");
    const req = makeReq({ adminToken: token });
    const res = makeRes();
    const next = jest.fn() as unknown as NextFunction;

    requireOneOfAuth(req, res as unknown as Response, next);

    expect(next).toHaveBeenCalled();
    expect((req as { actor?: Actor }).actor).toEqual({
      role: "admin",
      id: "admin",
      name: "admin",
    });
  });

  it("responds 401 when neither token is present", () => {
    const req = makeReq({});
    const res = makeRes();
    const next = jest.fn() as unknown as NextFunction;

    requireOneOfAuth(req, res as unknown as Response, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it("responds 401 when both tokens are invalid", () => {
    const req = makeReq({ jwt: "garbage", adminToken: "garbage" });
    const res = makeRes();
    const next = jest.fn() as unknown as NextFunction;

    requireOneOfAuth(req, res as unknown as Response, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it("prefers a valid jwt over an invalid adminToken without rejecting", () => {
    const token = signSessionToken({ userId: "u1", email: "a@b.c" });
    const req = makeReq({ jwt: token, adminToken: "garbage" });
    const res = makeRes();
    const next = jest.fn() as unknown as NextFunction;

    requireOneOfAuth(req, res as unknown as Response, next);

    expect(next).toHaveBeenCalled();
    expect((req as { actor?: Actor }).actor?.role).toBe("user");
  });

  it("fails closed on a revoked admin token after sign-out", () => {
    const token = issueAdminToken("admin");
    revokeAdminToken(getAdminKid(token) as string);

    const req = makeReq({ adminToken: token });
    const res = makeRes();
    const next = jest.fn() as unknown as NextFunction;

    requireOneOfAuth(req, res as unknown as Response, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(401);
  });
});

describe("actorOf", () => {
  it("returns the actor when present", () => {
    const req = {
      actor: { role: "user", id: "u1", name: "a@b.c" },
    } as unknown as Request;
    const res = makeRes();
    expect(actorOf(req, res as unknown as Response)).toEqual({
      role: "user",
      id: "u1",
      name: "a@b.c",
    });
  });

  it("responds 401 and returns null when the route ran without middleware", () => {
    const req = makeReq({});
    const res = makeRes();
    expect(actorOf(req, res as unknown as Response)).toBeNull();
    expect(res.status).toHaveBeenCalledWith(401);
  });
});