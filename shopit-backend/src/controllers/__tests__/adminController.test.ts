import { Request, Response } from "express";

const verifyAdminCredentialsMock = jest.fn();
const issueAdminTokenMock = jest.fn(() => "admin-token");
const adminUserMock = jest.fn();
const revokeAdminTokenMock = jest.fn();
const getAdminKidMock = jest.fn((_token: unknown): string | undefined => "kid-1");
const rateLimitMock = jest.fn((_key: string) => ({
  allowed: true,
  remaining: 4,
  resetAt: 0,
}));

jest.mock("../../middleware/adminAuth", () => ({
  issueAdminToken: issueAdminTokenMock,
  verifyAdminCredentials: verifyAdminCredentialsMock,
  adminUser: adminUserMock,
  revokeAdminToken: revokeAdminTokenMock,
  getAdminKid: getAdminKidMock,
}));

jest.mock("../../utils/rateLimit", () => ({
  rateLimit: rateLimitMock,
}));

const signinController = require("../adminController").default;
const { adminSessionController, adminSignoutController } = require("../adminController");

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

type MockReq = {
  body?: unknown;
  method?: string;
  ip?: string;
  admin?: unknown;
};

beforeEach(() => {
  jest.clearAllMocks();
  rateLimitMock.mockReturnValue({ allowed: true, remaining: 4, resetAt: 0 });
  issueAdminTokenMock.mockReturnValue("admin-token");
  verifyAdminCredentialsMock.mockReturnValue(true);
  adminUserMock.mockReturnValue({ admin: true, username: "owner" });
});

describe("adminSigninController", () => {
  it("rejects non-POST with 405", async () => {
    const res = makeRes();
    await signinController(
      { body: {}, method: "GET", ip: "1.1.1.1" } as unknown as Request,
      res as unknown as Response
    );
    expect(res.status).toHaveBeenCalledWith(405);
  });

  it("rejects missing credentials with 400", async () => {
    const res = makeRes();
    await signinController(
      { body: {}, method: "POST", ip: "1.1.1.1" } as unknown as Request,
      res as unknown as Response
    );
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        message: "Username and password are required",
      })
    );
    expect(verifyAdminCredentialsMock).not.toHaveBeenCalled();
  });

  it("issues an admin token for valid credentials", async () => {
    const res = makeRes();
    await signinController(
      {
        body: { username: "owner", password: "pw" },
        method: "POST",
        ip: "1.1.1.1",
      } as unknown as Request,
      res as unknown as Response
    );
    expect(verifyAdminCredentialsMock).toHaveBeenCalledWith("owner", "pw");
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      username: "owner",
      adminToken: "admin-token",
    });
  });

  it("rejects wrong credentials with a non-disclosing message", async () => {
    verifyAdminCredentialsMock.mockReturnValue(false);
    const res = makeRes();
    await signinController(
      {
        body: { username: "owner", password: "bad" },
        method: "POST",
        ip: "1.1.1.1",
      } as unknown as Request,
      res as unknown as Response
    );
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: "Invalid username or password" })
    );
    expect(issueAdminTokenMock).not.toHaveBeenCalled();
  });

  it("rate-limits with a key separate from the user signin bucket", async () => {
    rateLimitMock.mockReturnValue({ allowed: false, remaining: 0, resetAt: 0 });
    const res = makeRes();
    await signinController(
      {
        body: { username: "owner", password: "pw" },
        method: "POST",
        ip: "9.9.9.9",
      } as unknown as Request,
      res as unknown as Response
    );
    expect(res.status).toHaveBeenCalledWith(429);
    expect(rateLimitMock).toHaveBeenCalledWith(
      "adminSignin:9.9.9.9",
      expect.objectContaining({ max: 5 })
    );
    // Distinct keys mean customer login bursts cannot exhaust admin attempts.
    expect(rateLimitMock.mock.calls[0][0]).not.toBe("signin:9.9.9.9");
    expect(verifyAdminCredentialsMock).not.toHaveBeenCalled();
  });
});

describe("adminSessionController", () => {
  it("rejects non-POST with 405", async () => {
    const res = makeRes();
    await adminSessionController(
      { body: {}, method: "GET" } as unknown as Request,
      res as unknown as Response
    );
    expect(res.status).toHaveBeenCalledWith(405);
  });

  it("fails closed and issues no token when req.admin is missing", async () => {
    adminUserMock.mockReturnValue(null);
    const res = makeRes();
    await adminSessionController(
      { body: {}, method: "POST" } as unknown as Request,
      res as unknown as Response
    );
    // adminUser itself responds 401 and returns null; the controller must
    // return without issuing anything.
    expect(adminUserMock).toHaveBeenCalled();
    expect(issueAdminTokenMock).not.toHaveBeenCalled();
    expect(res.json).not.toHaveBeenCalled();
  });

  it("re-issues a fresh admin token for an authenticated admin", async () => {
    const res = makeRes();
    await adminSessionController(
      { body: { adminToken: "tok" }, method: "POST" } as unknown as Request,
      res as unknown as Response
    );
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      username: "owner",
      adminToken: "admin-token",
    });
  });
});

describe("adminSignoutController", () => {
  it("rejects non-POST with 405", async () => {
    const res = makeRes();
    await adminSignoutController(
      { body: {}, method: "GET" } as unknown as Request,
      res as unknown as Response
    );
    expect(res.status).toHaveBeenCalledWith(405);
    expect(revokeAdminTokenMock).not.toHaveBeenCalled();
  });

  it("fails closed and revokes nothing when req.admin is missing", async () => {
    adminUserMock.mockReturnValue(null);
    const res = makeRes();
    await adminSignoutController(
      { body: { adminToken: "tok" }, method: "POST" } as unknown as Request,
      res as unknown as Response
    );
    // adminUser itself responds 401 and returns null; nothing is revoked.
    expect(revokeAdminTokenMock).not.toHaveBeenCalled();
    expect(getAdminKidMock).not.toHaveBeenCalled();
  });

  it("revokes the token's key so the token stops verifying server-side", async () => {
    const res = makeRes();
    await adminSignoutController(
      { body: { adminToken: "tok" }, method: "POST" } as unknown as Request,
      res as unknown as Response
    );
    expect(getAdminKidMock).toHaveBeenCalledWith("tok");
    expect(revokeAdminTokenMock).toHaveBeenCalledWith("kid-1");
    expect(res.status).toHaveBeenCalledWith(200);
  });

  it("still signs the browser out when the token is too malformed to read a kid from", async () => {
    // A garbage token cannot pass requireAdmin anyway, but sign-out must not
    // depend on a readable kid: the client clears its cookie regardless.
    getAdminKidMock.mockReturnValue(undefined);
    const res = makeRes();
    await adminSignoutController(
      { body: { adminToken: "garbage" }, method: "POST" } as unknown as Request,
      res as unknown as Response
    );
    expect(revokeAdminTokenMock).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(200);
  });
});