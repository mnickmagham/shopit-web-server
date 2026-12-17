import Cookies from "js-cookie";
import axios from "axios";

// Admin session lives in its own cookie and its own Redux-free state: it must
// never mix with the customer `session` cookie, because the backend treats the
// two as separate auth namespaces with separate signing secrets. The token is
// deliberately NOT HttpOnly — the client has to read it to put it in the POST
// body, the same way the customer session cookie works (see
// app/profile/tools/handleSession.ts). The security boundary is the server
// secret, not cookie visibility.

export const ADMIN_COOKIE = "admin_session";

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;

export const getAdminToken = (): string | undefined =>
  Cookies.get(ADMIN_COOKIE);

export const clearAdminToken = () => Cookies.remove(ADMIN_COOKIE);

// input: username, password
// output: { username, adminToken } | { error: string }
export const handleAdminSignin = async (
  username: string,
  password: string
): Promise<{ username: string; adminToken: string } | { error: string }> => {
  if (!username || !password) {
    return { error: "لطفا همه فیلد ها را پر کنید" };
  }
  try {
    const res = await axios.post(`${baseUrl}/api/admin/signin`, {
      username,
      password,
    });
    if (res.status === 200) {
      // 24h of cookie so the 18h token is always the shorter party: the
      // cookie must never evict a token the server would still accept, or
// the admin is asked to re-login for no server-side reason.
      Cookies.set(ADMIN_COOKIE, res.data.adminToken, { expires: 24 });
      return res.data;
    }
    return { error: "Something went wrong" };
  } catch (error: unknown) {
    // The endpoint never discloses whether the username or the password was
    // wrong — both produce the same 400 body, so the form shows one message.
    const message =
      typeof error === "object" &&
      error !== null &&
      "response" in error &&
      typeof (error as { response?: { data?: { message?: string } } }).response
        ?.data?.message === "string"
        ? (error as { response: { data: { message: string } } }).response.data
            .message
        : "خطا در برقراری ارتباط با سرور";
    return { error: message };
  }
};

// True only when the server itself answered 401 — the session is genuinely
// dead. Every other failure (network down, 5xx, timeout) must NOT be
// treated as "expired": a blip must not log the admin out.
const isUnauthorized = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  "response" in error &&
  (error as { response?: { status?: number } }).response?.status === 401;

// Restores the admin session on mount by trading the stored admin token for a
// fresh one. Mirrors the user-side session restore so a reloaded /panel does
// not re-prompt for the password.
// output: { username, adminToken } | { error: string }
export const handleAdminSession = async (): Promise<
  { username: string; adminToken: string } | { error: string }
> => {
  const token = getAdminToken();
  if (!token) {
    return { error: "no-session" };
  }
  try {
    const res = await axios.post(`${baseUrl}/api/admin/session`, {
      adminToken: token,
    });
    if (res.status === 200) {
      // Same contract as signin: the cookie outlives the token so the token
      // is always what forces a re-login, never a client-side clock.
      Cookies.set(ADMIN_COOKIE, res.data.adminToken, { expires: 24 });
      return res.data;
    }
    return { error: "Something went wrong" };
  } catch (error: unknown) {
    if (isUnauthorized(error)) {
      // The server rejected the token: the session is dead — drop it so the
      // panel shows the signin form rather than spinning.
      clearAdminToken();
      return { error: "session-expired" };
    }
    // Network error or 5xx: the cookie may still hold a valid token. Keep it
    // and let the admin retry instead of forcing a fresh login.
    return { error: "connection-error" };
  }
};

// Ends the admin session. Calls the server-side revoke FIRST so the token
// stops verifying even if it was copied; the cookie is cleared whatever the
// server says — a dead network must not leave a "logged in" panel behind.
// output: { ok: true } | { error: string }
export const handleAdminSignout = async (): Promise<
  { ok: true } | { error: string }
> => {
  const token = getAdminToken();
  if (token) {
    try {
      await axios.post(`${baseUrl}/api/admin/signout`, { adminToken: token });
    } catch {
      // Revoke failed (network/5xx): still clear the cookie below. The token
      // expires on its own (18h) or on the next server restart either way.
    }
  }
  clearAdminToken();
  return { ok: true };
};