import axios from "axios";

// The four ticket calls beyond create share one module because they are one
// shape: token in the body, { error } on failure, typed payload on success.
// output types mirror shopit-backend/src/controllers/ticketsController.ts.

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

// input: token
// output: { tickets: Ticket[] } | { error: string }
export const handleListTickets = async (token: string) => {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;
  try {
    const res = await axios.post(`${baseUrl}/api/tickets/list`, {
      jwt: token,
    });
    if (res.status === 200) {
      return res.data;
    }
    return { error: "Something went wrong" };
  } catch (error: any) {
    return { error: error.response?.data?.message || "خطا در برقراری ارتباط" };
  }
};

// input: token, id
// output: { ticket: Ticket } | { error: string }
export const handleGetTicket = async (token: string, id: string) => {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;
  try {
    const res = await axios.post(`${baseUrl}/api/tickets/get`, {
      jwt: token,
      id,
    });
    if (res.status === 200) {
      return res.data;
    }
    return { error: "Something went wrong" };
  } catch (error: any) {
    return { error: error.response?.data?.message || "خطا در برقراری ارتباط" };
  }
};

// input: token, id, text
// output: { ticket: Ticket } | { error: string }
// Closed tickets answer 409 — surfaced as an error string, the caller renders
// it; the backend is the only authority on whether sending is allowed.
export const handleSendMessage = async (
  token: string,
  id: string,
  text: string
) => {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;
  if (text.trim() === "") {
    return { error: "لطفا متن پیام را وارد کنید" };
  }
  try {
    const res = await axios.post(`${baseUrl}/api/tickets/message`, {
      jwt: token,
      id,
      text,
    });
    if (res.status === 200) {
      return res.data;
    }
    return { error: "Something went wrong" };
  } catch (error: any) {
    return { error: error.response?.data?.message || "خطا در برقراری ارتباط" };
  }
};

// input: token, id
// output: { ticket: Ticket } | { error: string }
// Clears the caller's own unread badge; the admin side keeps its own.
export const handleMarkRead = async (token: string, id: string) => {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;
  try {
    const res = await axios.post(`${baseUrl}/api/tickets/read`, {
      jwt: token,
      id,
    });
    if (res.status === 200) {
      return res.data;
    }
    return { error: "Something went wrong" };
  } catch (error: any) {
    return { error: error.response?.data?.message || "خطا در برقراری ارتباط" };
  }
};