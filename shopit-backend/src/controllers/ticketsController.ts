import { Request, Response } from "express";
import Ticket from "../models/Ticket";
import { actorOf, Actor } from "../middleware/dualAuth";

// Support tickets: one chat thread per user. These endpoints serve BOTH
// audiences — a customer's `jwt` and an admin's `adminToken` — so the routes
// sit behind requireOneOfAuth and identity is read from req.actor, never from
// the request body. Ownership is enforced per request: a user only ever sees
// their own tickets, and foreign tickets 404 (never 403) so the existence of
// another user's ticket is never disclosed.

const SUBJECT_MAX = 120;
const MESSAGE_MAX = 2000;
const STATUSES = ["open", "closed"] as const;
type Status = (typeof STATUSES)[number];

function isStatus(value: unknown): value is Status {
  return value === "open" || value === "closed";
}

// Fail-closed accessor mirroring authUser/adminUser: 401 + null when the
// route ran without requireOneOfAuth.
function actorUser(req: Request, res: Response): Actor | null {
  return actorOf(req, res);
}

// A user may only ever reach their own tickets; admins bypass the ownership
// check. Foreign tickets read as missing — same 404 as a ghost id.
function ownsOrAdmin(
  ticket: { userId: string },
  actor: Actor
): boolean {
  return actor.role === "admin" || ticket.userId === actor.id;
}

// POST /api/tickets/create — body: { subject, message }
// Opens a ticket with the caller's first message embedded; the admin side
// gets an unread badge immediately.
// output: { ticket } (201)
export async function createTicket(req: Request, res: Response) {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method not allowed" });
  }
  const actor = actorUser(req, res);
  if (!actor) return;

  const { subject, message } = req.body ?? {};
  if (
    typeof subject !== "string" ||
    subject.trim() === "" ||
    subject.length > SUBJECT_MAX
  ) {
    return res
      .status(400)
      .json({ message: `subject must be a non-empty string up to ${SUBJECT_MAX} characters` });
  }
  if (
    typeof message !== "string" ||
    message.trim() === "" ||
    message.length > MESSAGE_MAX
  ) {
    return res
      .status(400)
      .json({ message: `message must be a non-empty string up to ${MESSAGE_MAX} characters` });
  }

  try {
    const now = new Date().toISOString();
    const ticket = await Ticket.create({
      subject: subject.trim(),
      userId: actor.id,
      status: "open",
      messages: [
        {
          sender: "user",
          senderName: actor.name,
          text: message.trim(),
          date: now,
        },
      ],
      userUnread: false,
      adminUnread: true,
      lastMessageAt: now,
    });
    return res.status(201).json({ ticket });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Internal server error", error: error });
  }
}

// POST /api/tickets/list — body: { status?, search?, unreadOnly? }
// Users see only their own tickets; the admin-only filters are ignored for
// them. Admin gets everything, with optional status/search/unreadOnly.
// output: { tickets } (200)
export async function listTickets(req: Request, res: Response) {
  const actor = actorUser(req, res);
  if (!actor) return;

  const { status, search, unreadOnly } = req.body ?? {};

  if (actor.role !== "admin") {
    try {
      const tickets = await Ticket.find({ userId: actor.id }).sort({
        lastMessageAt: -1,
        _id: -1,
      });
      return res.status(200).json({ tickets });
    } catch (error) {
      return res
        .status(500)
        .json({ message: "Internal server error", error: error });
    }
  }

  if (status !== undefined && !isStatus(status)) {
    return res
      .status(400)
      .json({ message: `status must be one of: ${STATUSES.join(", ")}` });
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const query: Record<string, any> = {};
    if (status) query.status = status;
    if (unreadOnly) query.adminUnread = true;
    if (typeof search === "string" && search.trim() !== "") {
      const rx = new RegExp(
        search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i"
      );
      query.$or = [{ subject: rx }, { userId: rx }];
    }
    const tickets = await Ticket.find(query).sort({
      lastMessageAt: -1,
      _id: -1,
    });
    return res.status(200).json({ tickets });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Internal server error", error: error });
  }
}

// POST /api/tickets/get — body: { id }
// Owner or admin. Missing and foreign tickets both 404 — same shape, so no
// existence oracle for other users' tickets.
// output: { ticket } (200)
export async function getTicket(req: Request, res: Response) {
  const actor = actorUser(req, res);
  if (!actor) return;

  const { id } = req.body ?? {};
  if (typeof id !== "string" || id === "") {
    return res.status(400).json({ message: "id must be a string" });
  }

  try {
    const ticket = await Ticket.findById(id);
    if (!ticket || !ownsOrAdmin(ticket, actor)) {
      return res.status(404).json({ message: "Ticket not found" });
    }
    return res.status(200).json({ ticket });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Internal server error", error: error });
  }
}

// POST /api/tickets/message — body: { id, text }
// Appends a message from the caller's side and flips the OTHER side's unread
// flag. Closed tickets reject new messages with 409 until an admin reopens
// them. The update is a plain patch object (one atomic write) to keep
// message-append and flag-flip from drifting apart under concurrency.
// output: { ticket } (200)
export async function sendTicketMessage(req: Request, res: Response) {
  const actor = actorUser(req, res);
  if (!actor) return;

  const { id, text } = req.body ?? {};
  if (
    typeof text !== "string" ||
    text.trim() === "" ||
    text.length > MESSAGE_MAX
  ) {
    return res
      .status(400)
      .json({ message: `text must be a non-empty string up to ${MESSAGE_MAX} characters` });
  }
  if (typeof id !== "string" || id === "") {
    return res.status(400).json({ message: "id must be a string" });
  }

  try {
    const ticket = await Ticket.findById(id);
    if (!ticket || !ownsOrAdmin(ticket, actor)) {
      return res.status(404).json({ message: "Ticket not found" });
    }
    if (ticket.status === "closed") {
      return res.status(409).json({ message: "Ticket is closed" });
    }

    const sender = actor.role === "admin" ? "admin" : "user";
    const now = new Date().toISOString();
    const updated = await Ticket.findByIdAndUpdate(
      id,
      {
        messages: [
          ...ticket.messages,
          { sender, senderName: actor.name, text: text.trim(), date: now },
        ],
        lastMessageAt: now,
        ...(sender === "user" ? { adminUnread: true } : { userUnread: true }),
      },
      { new: true }
    );
    return res.status(200).json({ ticket: updated });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Internal server error", error: error });
  }
}

// POST /api/tickets/read — body: { id }
// Clears the CALLER's own unread flag only — the other side keeps its badge.
// output: { ticket } (200)
export async function markTicketRead(req: Request, res: Response) {
  const actor = actorUser(req, res);
  if (!actor) return;

  const { id } = req.body ?? {};
  if (typeof id !== "string" || id === "") {
    return res.status(400).json({ message: "id must be a string" });
  }

  try {
    const ticket = await Ticket.findById(id);
    if (!ticket || !ownsOrAdmin(ticket, actor)) {
      return res.status(404).json({ message: "Ticket not found" });
    }
    const field = actor.role === "admin" ? "adminUnread" : "userUnread";
    const updated = await Ticket.findByIdAndUpdate(id, { [field]: false }, { new: true });
    return res.status(200).json({ ticket: updated });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Internal server error", error: error });
  }
}

// POST /api/tickets/status — body: { id, status } — admin only.
// Closing silences the thread (send returns 409); reopening lets messages
// flow again. Users get 403 — this is a role rule, not an ownership one, so
// the failure is disclosed rather than hidden.
// output: { ticket } (200)
export async function setTicketStatus(req: Request, res: Response) {
  const actor = actorUser(req, res);
  if (!actor) return;

  const { id, status } = req.body ?? {};
  if (actor.role !== "admin") {
    return res.status(403).json({ message: "Admin access required" });
  }
  if (!isStatus(status)) {
    return res
      .status(400)
      .json({ message: `status must be one of: ${STATUSES.join(", ")}` });
  }
  if (typeof id !== "string" || id === "") {
    return res.status(400).json({ message: "id must be a string" });
  }

  try {
    const ticket = await Ticket.findById(id);
    if (!ticket) {
      return res.status(404).json({ message: "Ticket not found" });
    }
    const updated = await Ticket.findByIdAndUpdate(id, { status }, { new: true });
    return res.status(200).json({ ticket: updated });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Internal server error", error: error });
  }
}