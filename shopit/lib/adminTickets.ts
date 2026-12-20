import axios from "axios";
import { getAdminToken } from "./adminSession";

// Admin-side ticket API calls. Identity travels as `adminToken` in the POST
// body (the dual-auth middleware accepts it next to the customer `jwt`);
// the token is read from the admin cookie here so callers never handle it.
// Types mirror shopit-backend/src/controllers/ticketsController.ts.

export interface TicketMessage {
  sender: "user" | "admin";
  senderName: string;
  text: string;
  date: string; // ISO-8601 string
}

export interface Ticket {
  _id: string;
  subject: string;
  userId: string;
  status: "open" | "closed";
  messages: TicketMessage[];
  userUnread: boolean;
  adminUnread: boolean;
  lastMessageAt: string;
}

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;

// A 401 means the admin session is dead; every other failure is transient.
// Mirrors lib/adminSession.ts so a network blip never reads as "expired".
const isUnauthorized = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  "response" in error &&
  (error as { response?: { status?: number } }).response?.status === 401;

const fail = (error: unknown) =>
  isUnauthorized(error)
    ? { error: "unauthorized" as const }
    : { error: "connection" as const };

// input: { status?, search?, unreadOnly? }
// output: { tickets: Ticket[] } | { error: "unauthorized" | "connection" }
export const fetchAdminTickets = async (filters?: {
  status?: "open" | "closed";
  search?: string;
  unreadOnly?: boolean;
}) => {
  const adminToken = getAdminToken();
  if (!adminToken) return { error: "unauthorized" as const };
  try {
    const res = await axios.post(`${baseUrl}/api/tickets/list`, {
      adminToken,
      ...filters,
    });
    if (res.status === 200) return res.data;
    return { error: "connection" as const };
  } catch (error: unknown) {
    return fail(error);
  }
};

// input: id
// output: { ticket: Ticket } | { error: "unauthorized" | "connection" }
export const fetchAdminTicket = async (id: string) => {
  const adminToken = getAdminToken();
  if (!adminToken) return { error: "unauthorized" as const };
  try {
    const res = await axios.post(`${baseUrl}/api/tickets/get`, {
      adminToken,
      id,
    });
    if (res.status === 200) return res.data;
    return { error: "connection" as const };
  } catch (error: unknown) {
    return fail(error);
  }
};

// input: id, text
// output: { ticket: Ticket } | { error: "unauthorized" | "connection" | string }
// Closed tickets answer 409 — the server's message is surfaced verbatim.
export const sendAdminTicketMessage = async (id: string, text: string) => {
  const adminToken = getAdminToken();
  if (!adminToken) return { error: "unauthorized" as const };
  if (text.trim() === "") return { error: "لطفا متن پیام را وارد کنید" };
  try {
    const res = await axios.post(`${baseUrl}/api/tickets/message`, {
      adminToken,
      id,
      text,
    });
    if (res.status === 200) return res.data;
    return { error: "connection" as const };
  } catch (error: unknown) {
    if (isUnauthorized(error)) return { error: "unauthorized" as const };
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

// input: id — clears the admin side's own unread badge
// output: { ticket: Ticket } | { error: "unauthorized" | "connection" }
export const markAdminTicketRead = async (id: string) => {
  const adminToken = getAdminToken();
  if (!adminToken) return { error: "unauthorized" as const };
  try {
    const res = await axios.post(`${baseUrl}/api/tickets/read`, {
      adminToken,
      id,
    });
    if (res.status === 200) return res.data;
    return { error: "connection" as const };
  } catch (error: unknown) {
    return fail(error);
  }
};

// input: id, status — admin-only on the server (users get 403)
// output: { ticket: Ticket } | { error: "unauthorized" | "connection" }
export const setAdminTicketStatus = async (
  id: string,
  status: "open" | "closed"
) => {
  const adminToken = getAdminToken();
  if (!adminToken) return { error: "unauthorized" as const };
  try {
    const res = await axios.post(`${baseUrl}/api/tickets/status`, {
      adminToken,
      id,
      status,
    });
    if (res.status === 200) return res.data;
    return { error: "connection" as const };
  } catch (error: unknown) {
    return fail(error);
  }
};