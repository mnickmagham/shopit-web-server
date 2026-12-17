import { Request, Response } from "express";
import {
  issueAdminToken,
  verifyAdminCredentials,
  adminUser,
  getAdminKid,
  revokeAdminToken,
} from "../middleware/adminAuth";
import { rateLimit } from "../utils/rateLimit";

// Admin signin. Deliberately NOT wired to the user auth flow: this endpoint
// never touches the users collection, never issues a session token, and its
// rate-limit bucket is separate from the user signin bucket so a customer
// hammering their own login cannot exhaust admin attempts (or vice versa).
// input: { username, password }
// success output: { username, adminToken }
export default async function adminSigninController(
  req: Request,
  res: Response
) {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  const { username, password } = req.body ?? {};

  if (!username || !password) {
    return res
      .status(400)
      .json({ message: "Username and password are required" });
  }

  // Separate key from the user signin limiter ("signin:<ip>") by design.
  const rateKey = `adminSignin:${req.ip ?? "unknown"}`;
  const rate = rateLimit(rateKey, { max: 5, windowMs: 60_000 });
  if (!rate.allowed) {
    return res
      .status(429)
      .json({ message: "Too many attempts. Try again later." });
  }

  // Same message for unknown username and wrong password: the endpoint never
  // discloses which half was wrong.
  if (!verifyAdminCredentials(username, password)) {
    return res.status(400).json({ message: "Invalid username or password" });
  }

  const token = issueAdminToken(String(username));
  return res.status(200).json({ username: String(username), adminToken: token });
}

// Restores/extends an admin session from an existing admin token. Each call
// mints a token under a NEW session key, so a page reload does not force the
// password to be retyped while the previous token keeps working until its own
// expiry. Mirrors the user flow's `{ token }` branch.
// input: { adminToken }
// success output: { username, adminToken }  (fresh token)
// failure: 401 with the same "invalid" message as a bad password
export async function adminSessionController(req: Request, res: Response) {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  const admin = adminUser(req, res);
  if (!admin) return;

  // adminUser already verified the token; issue a fresh one to extend it.
  return res.status(200).json({
    username: admin.username,
    adminToken: issueAdminToken(admin.username),
  });
}

// Ends an admin session server-side. Deleting the client cookie alone leaves
// the token usable for anyone who copied it; this destroys the session key so
// the token stops verifying. Mounted behind requireAdmin, so the token being
// revoked is always one this process minted and verified.
// input: { adminToken }
// success output: { message }
export async function adminSignoutController(req: Request, res: Response) {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  const admin = adminUser(req, res);
  if (!admin) return;

  const kid = getAdminKid(req.body?.adminToken);
  if (typeof kid === "string") {
    revokeAdminToken(kid);
  }
  // A token too malformed to read a kid from cannot reach this point anyway
  // (requireAdmin rejects it first), but sign-out still reports success: the
  // client's job — clearing its cookie — is unaffected.
  return res.status(200).json({ message: "Signed out" });
}