import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { AuthPayload } from "./auth";
import { AdminTokenPayload } from "./adminAuth";

// The ticket endpoints are the first surface both audiences share, and the
// two auth systems do not speak to each other: customers carry a `jwt` body
// token signed with JWT_SECRET, admins carry an `adminToken` signed with a
// per-login random key. Rather than duplicate every ticket controller, this
// middleware accepts EITHER credential and normalises the result to one
// actor shape on req.actor. Controllers then enforce ownership/role from
// req.actor — never from the request body.
//
// Fail-closed contract, same as requireAuth/requireAdmin: no verifiable
// credential means 401 and next() is never called.

export interface Actor {
  role: "user" | "admin";
  id: string;
  name: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      actor?: Actor;
    }
  }
}

// Verifies the admin token against adminAuth's per-login key store. The key
// map itself stays private to adminAuth; getAdminSessionKey is the narrow
// seam exported for this one purpose, so verification logic lives in exactly
// one place and the two middleware cannot drift apart.
function verifyAdminBody(token: unknown): AdminTokenPayload | null {
  if (typeof token !== "string" || token === "") return null;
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
  if (!kid) return null;
  const { getAdminSessionKey } = require("./adminAuth") as {
    getAdminSessionKey: (
      kid: string
    ) => { key: string; expiresAt: number } | undefined;
  };
  const entry = getAdminSessionKey(kid);
  if (!entry || entry.expiresAt <= Date.now()) return null;
  try {
    const payload = jwt.verify(token, entry.key) as AdminTokenPayload;
    if (payload.admin !== true || typeof payload.username !== "string") {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

function verifyUserBody(token: unknown): AuthPayload | null {
  if (typeof token !== "string" || token === "") return null;
  const secret = process.env.JWT_SECRET;
  if (!secret) return null; // misconfigured server: fail closed, not open
  try {
    const decoded = jwt.verify(token, secret) as AuthPayload;
    if (!decoded.userId) return null;
    return decoded;
  } catch {
    return null;
  }
}

export function requireOneOfAuth(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const body = req.body ?? {};
  // Each credential is attempted independently and the first one that
  // verifies decides the role: an invalid jwt does not mask a valid
  // adminToken, and vice versa.
  const user = verifyUserBody(body.jwt);
  if (user) {
    req.actor = { role: "user", id: user.userId, name: user.email };
    return next();
  }
  const admin = verifyAdminBody(body.adminToken);
  if (admin) {
    req.actor = { role: "admin", id: admin.username, name: admin.username };
    return next();
  }
  return res.status(401).json({ message: "Authentication required" });
}

// Fail-closed accessor mirroring authUser/adminUser: returns req.actor or
// responds 401 and returns null. A route mounted without requireOneOfAuth
// can never reach its handler logic with an unverified identity.
export function actorOf(req: Request, res: Response): Actor | null {
  if (!req.actor) {
    res.status(401).json({ message: "Authentication required" });
    return null;
  }
  return req.actor;
}