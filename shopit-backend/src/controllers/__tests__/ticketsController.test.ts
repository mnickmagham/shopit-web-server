import { Request, Response } from "express";
import { Actor } from "../../middleware/dualAuth";

// Controller tests for the ticket endpoints. The model is mocked with an
// in-memory store whose findByIdAndUpdate supports both a patch object and
// the {$inc, $set} update shape the send path uses, so unread-flag flips are
// asserted through real update semantics, not mock call counts.

const TicketFind = jest.fn();
const TicketFindById = jest.fn();
const TicketCreate = jest.fn();
const TicketFindByIdAndUpdate = jest.fn();

let store: Record<string, unknown>[] = [];
let idSeq = 0;

const clone = (v: unknown) => JSON.parse(JSON.stringify(v));

function applyUpdate(doc: Record<string, unknown>, update: object): void {
  if (
    typeof update === "object" &&
    update !== null &&
    "$inc" in (update as object)
  ) {
    const inc = (update as { $inc: Record<string, number> }).$inc;
    for (const [k, n] of Object.entries(inc)) {
      doc[k] = (Number(doc[k]) || 0) + n;
    }
    if ("$set" in (update as object)) {
      applyUpdate(doc, (update as { $set: object }).$set);
    }
    return;
  }
  Object.assign(doc, update);
}

jest.mock("../../models/Ticket", () => ({
  __esModule: true,
  default: class Ticket {
    static find = TicketFind;
    static findById = TicketFindById;
    static create = TicketCreate;
    static findByIdAndUpdate = TicketFindByIdAndUpdate;
  },
}));

// The controller reaches dualAuth (and jsonwebtoken) through its actorOf
// import. The real jsonwebtoken cannot load on this Node version (its
// buffer-equal-constant-time dependency touches a removed Buffer API), so it
// is mocked repo-style; the ticket controller never signs or verifies tokens
// itself, so the mock only needs to exist.
jest.mock("jsonwebtoken", () => ({
  sign: jest.fn(),
  verify: jest.fn(),
  decode: jest.fn(),
}));

const ticketsController = require("../ticketsController");
const listTickets = ticketsController.listTickets;
const getTicket = ticketsController.getTicket;
const createTicket = ticketsController.createTicket;
const sendTicketMessage = ticketsController.sendTicketMessage;
const markTicketRead = ticketsController.markTicketRead;
const setTicketStatus = ticketsController.setTicketStatus;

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

const userActor: Actor = { role: "user", id: "u1", name: "user@x.com" };
const adminActor: Actor = { role: "admin", id: "admin", name: "admin" };
const otherUser: Actor = { role: "user", id: "u2", name: "other@x.com" };

function makeReq(body: unknown, actor?: Actor, method = "POST") {
  return {
    body,
    method,
    actor,
  } as unknown as Request & { actor?: Actor };
}

function seed(items: Record<string, unknown>[]) {
  store = items.map((t) => clone(t));
  idSeq = store.length;
}

function ticketDoc(overrides: Record<string, unknown> = {}) {
  idSeq += 1;
  return {
    _id: `t${idSeq}`,
    subject: "Where is my order?",
    userId: "u1",
    status: "open",
    messages: [],
    userUnread: false,
    adminUnread: false,
    lastMessageAt: "",
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

interface ChainableQuery {
  sort: jest.Mock;
  skip: jest.Mock;
  limit: jest.Mock;
  then: (cb: (v: unknown) => void) => void;
}

function makeQueryMock(data: unknown): ChainableQuery {
  return {
    sort: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    then: (onFulfilled: (v: unknown) => void) => onFulfilled(clone(data)),
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  seed([]);
  TicketFindByIdAndUpdate.mockImplementation(
    (id: string, update: object, _opts?: object) => {
      const doc = store.find((t) => t._id === id);
      if (!doc) return Promise.resolve(null);
      applyUpdate(doc, update);
      return Promise.resolve(clone(doc));
    }
  );
  TicketFindById.mockImplementation((id: string) => {
    const doc = store.find((t) => t._id === id);
    return Promise.resolve(doc ? clone(doc) : null);
  });
});

describe("createTicket", () => {
  it("creates a ticket with the first message and sets adminUnread", async () => {
    TicketCreate.mockImplementation((doc: object) =>
      Promise.resolve(clone(doc))
    );
    const req = makeReq(
      { subject: "Broken item", message: "It arrived damaged." },
      userActor
    );
    const res = makeRes();
    await createTicket(req, res as unknown as Response);
    expect(res.status).toHaveBeenCalledWith(201);
    const created = TicketCreate.mock.calls[0][0];
    expect(created).toMatchObject({
      subject: "Broken item",
      userId: "u1",
      status: "open",
      adminUnread: true,
    });
    expect(created.messages).toHaveLength(1);
    expect(created.messages[0]).toMatchObject({
      sender: "user",
      text: "It arrived damaged.",
    });
  });

  it("rejects empty subject or message with 400", async () => {
    for (const body of [
      { subject: "", message: "hi" },
      { subject: "ok", message: "" },
      { subject: 5, message: "hi" },
    ]) {
      const res = makeRes();
      await createTicket(makeReq(body, userActor), res as unknown as Response);
      expect(res.status).toHaveBeenCalledWith(400);
    }
    expect(TicketCreate).not.toHaveBeenCalled();
  });

  it("rejects oversized fields with 400", async () => {
    const res = makeRes();
    await createTicket(
      makeReq(
        { subject: "a".repeat(121), message: "hi" },
        userActor
      ),
      res as unknown as Response
    );
    expect(res.status).toHaveBeenCalledWith(400);
    expect(TicketCreate).not.toHaveBeenCalled();
  });

  it("returns 405 for non-POST", async () => {
    const res = makeRes();
    await createTicket(makeReq({}, userActor, "GET"), res as unknown as Response);
    expect(res.status).toHaveBeenCalledWith(405);
  });
});

describe("listTickets", () => {
  it("a user sees only their own tickets", async () => {
    seed([
      ticketDoc({ userId: "u1" }),
      ticketDoc({ userId: "u2", subject: "Other" }),
    ]);
    TicketFind.mockReturnValue(makeQueryMock(store));
    const res = makeRes();
    await listTickets(makeReq({}, userActor), res as unknown as Response);
    const query = TicketFind.mock.calls[0][0];
    expect(query).toEqual({ userId: "u1" });
  });

  it("admin sees everything, with optional status filter", async () => {
    seed([ticketDoc()]);
    TicketFind.mockReturnValue(makeQueryMock(store));
    const res = makeRes();
    await listTickets(
      makeReq({ status: "closed" }, adminActor),
      res as unknown as Response
    );
    expect(TicketFind).toHaveBeenCalledWith({ status: "closed" });
  });

  it("admin search matches subject or user id, case-insensitively", async () => {
    seed([ticketDoc()]);
    TicketFind.mockReturnValue(makeQueryMock(store));
    const res = makeRes();
    await listTickets(
      makeReq({ search: "ORDER" }, adminActor),
      res as unknown as Response
    );
    const query = TicketFind.mock.calls[0][0] as { $or: object[] };
    expect(query.$or).toHaveLength(2);
  });

  it("admin unreadOnly filters on adminUnread", async () => {
    seed([ticketDoc()]);
    TicketFind.mockReturnValue(makeQueryMock(store));
    const res = makeRes();
    await listTickets(
      makeReq({ unreadOnly: true }, adminActor),
      res as unknown as Response
    );
    expect(TicketFind).toHaveBeenCalledWith({ adminUnread: true });
  });

  it("ignores status filter for users (own tickets have no admin view)", async () => {
    seed([ticketDoc()]);
    TicketFind.mockReturnValue(makeQueryMock(store));
    const res = makeRes();
    await listTickets(
      makeReq({ status: "closed" }, userActor),
      res as unknown as Response
    );
    expect(TicketFind).toHaveBeenCalledWith({ userId: "u1" });
  });

  it("rejects an invalid admin status value with 400", async () => {
    const res = makeRes();
    await listTickets(
      makeReq({ status: "banana" }, adminActor),
      res as unknown as Response
    );
    expect(res.status).toHaveBeenCalledWith(400);
  });
});

describe("getTicket", () => {
  it("returns the ticket to its owner", async () => {
    seed([ticketDoc()]);
    const res = makeRes();
    await getTicket(makeReq({ id: "t1" }, userActor), res as unknown as Response);
    expect(res.status).toHaveBeenCalledWith(200);
  });

  it("returns the ticket to the admin", async () => {
    seed([ticketDoc()]);
    const res = makeRes();
    await getTicket(makeReq({ id: "t1" }, adminActor), res as unknown as Response);
    expect(res.status).toHaveBeenCalledWith(200);
  });

  it("404s another user's ticket — never reveals it exists", async () => {
    seed([ticketDoc()]);
    const res = makeRes();
    await getTicket(makeReq({ id: "t1" }, otherUser), res as unknown as Response);
    expect(res.status).toHaveBeenCalledWith(404);
  });

  it("404s a missing ticket", async () => {
    const res = makeRes();
    await getTicket(makeReq({ id: "ghost" }, adminActor), res as unknown as Response);
    expect(res.status).toHaveBeenCalledWith(404);
  });

  it("rejects a non-string id with 400", async () => {
    const res = makeRes();
    await getTicket(makeReq({ id: 42 }, adminActor), res as unknown as Response);
    expect(res.status).toHaveBeenCalledWith(400);
  });
});

describe("sendTicketMessage", () => {
  it("appends a user message and flips adminUnread on", async () => {
    seed([ticketDoc()]);
    const req = makeReq({ id: "t1", text: "Any update?" }, userActor);
    const res = makeRes();
    await sendTicketMessage(req, res as unknown as Response);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(store[0].adminUnread).toBe(true);
    const messages = store[0].messages as Record<string, unknown>[];
    expect(messages).toHaveLength(1);
    expect(messages[0]).toMatchObject({
      sender: "user",
      senderName: "user@x.com",
      text: "Any update?",
    });
  });

  it("appends an admin message and flips userUnread on", async () => {
    seed([ticketDoc()]);
    const req = makeReq({ id: "t1", text: "Shipping tomorrow." }, adminActor);
    const res = makeRes();
    await sendTicketMessage(req, res as unknown as Response);
    expect(store[0].userUnread).toBe(true);
    expect(store[0].adminUnread).toBe(false);
    const messages = store[0].messages as Record<string, unknown>[];
    expect(messages[0]).toMatchObject({
      sender: "admin",
      senderName: "admin",
    });
  });

  it("rejects sending on a closed ticket", async () => {
    seed([ticketDoc({ status: "closed" })]);
    const res = makeRes();
    await sendTicketMessage(
      makeReq({ id: "t1", text: "hello?" }, userActor),
      res as unknown as Response
    );
    expect(res.status).toHaveBeenCalledWith(409);
    expect(store[0].messages).toHaveLength(0);
  });

  it("404s another user's ticket without appending", async () => {
    seed([ticketDoc()]);
    const res = makeRes();
    await sendTicketMessage(
      makeReq({ id: "t1", text: "sneaky" }, otherUser),
      res as unknown as Response
    );
    expect(res.status).toHaveBeenCalledWith(404);
    expect(store[0].messages).toHaveLength(0);
  });

  it("rejects empty or oversized text with 400", async () => {
    seed([ticketDoc()]);
    for (const text of ["", "   ", "x".repeat(2001)]) {
      const res = makeRes();
      await sendTicketMessage(
        makeReq({ id: "t1", text }, userActor),
        res as unknown as Response
      );
      expect(res.status).toHaveBeenCalledWith(400);
    }
  });

  it("updates lastMessageAt", async () => {
    seed([ticketDoc()]);
    const res = makeRes();
    await sendTicketMessage(
      makeReq({ id: "t1", text: "hello" }, userActor),
      res as unknown as Response
    );
    expect(store[0].lastMessageAt).not.toBe("");
  });
});

describe("markTicketRead", () => {
  it("clears the caller's own unread flag only", async () => {
    seed([ticketDoc({ userUnread: true, adminUnread: true })]);
    const res = makeRes();
    await markTicketRead(makeReq({ id: "t1" }, userActor), res as unknown as Response);
    expect(store[0].userUnread).toBe(false);
    expect(store[0].adminUnread).toBe(true);
  });

  it("clears adminUnread for the admin caller", async () => {
    seed([ticketDoc({ adminUnread: true })]);
    const res = makeRes();
    await markTicketRead(makeReq({ id: "t1" }, adminActor), res as unknown as Response);
    expect(store[0].adminUnread).toBe(false);
  });

  it("404s another user's ticket", async () => {
    seed([ticketDoc({ userUnread: true })]);
    const res = makeRes();
    await markTicketRead(makeReq({ id: "t1" }, otherUser), res as unknown as Response);
    expect(res.status).toHaveBeenCalledWith(404);
    expect(store[0].userUnread).toBe(true);
  });
});

describe("setTicketStatus", () => {
  it("admin closes a ticket", async () => {
    seed([ticketDoc()]);
    const res = makeRes();
    await setTicketStatus(
      makeReq({ id: "t1", status: "closed" }, adminActor),
      res as unknown as Response
    );
    expect(res.status).toHaveBeenCalledWith(200);
    expect(store[0].status).toBe("closed");
  });

  it("admin reopens a ticket", async () => {
    seed([ticketDoc({ status: "closed" })]);
    const res = makeRes();
    await setTicketStatus(
      makeReq({ id: "t1", status: "open" }, adminActor),
      res as unknown as Response
    );
    expect(store[0].status).toBe("open");
  });

  it("a user cannot change status — 403", async () => {
    seed([ticketDoc()]);
    const res = makeRes();
    await setTicketStatus(
      makeReq({ id: "t1", status: "closed" }, userActor),
      res as unknown as Response
    );
    expect(res.status).toHaveBeenCalledWith(403);
    expect(store[0].status).toBe("open");
  });

  it("rejects an invalid status value with 400", async () => {
    const res = makeRes();
    await setTicketStatus(
      makeReq({ id: "t1", status: "maybe" }, adminActor),
      res as unknown as Response
    );
    expect(res.status).toHaveBeenCalledWith(400);
  });

  it("404s a missing ticket", async () => {
    const res = makeRes();
    await setTicketStatus(
      makeReq({ id: "ghost", status: "closed" }, adminActor),
      res as unknown as Response
    );
    expect(res.status).toHaveBeenCalledWith(404);
  });
});