import Ticket from "../Ticket";

// Schema-shape assertions in the idiom of Wishlist.test.ts: the compiled
// schema object is the contract; no mongod involved.

describe("Ticket schema", () => {
  it("requires userId and subject", () => {
    expect(Ticket.schema.paths["userId"].options.required).toBe(true);
    expect(Ticket.schema.paths["subject"].options.required).toBe(true);
  });

  it("defaults status to open", () => {
    const status = Ticket.schema.path("status") as unknown as {
      options: { default: string };
      enumValues?: string[];
    };
    expect(status.options.default).toBe("open");
    expect(status.enumValues).toEqual(["open", "closed"]);
  });

  it("defaults both unread flags to false and messages to empty", () => {
    expect(Ticket.schema.paths["userUnread"].options.default).toBe(false);
    expect(Ticket.schema.paths["adminUnread"].options.default).toBe(false);
    expect(Ticket.schema.paths["messages"].options.default).toEqual([]);
  });

  it("stores messages with sender, text and date", () => {
    const messages = Ticket.schema.path("messages") as {
      schema: { paths: Record<string, { instance: string }> };
    };
    expect(messages.schema.paths["sender"].instance).toBe("String");
    expect(messages.schema.paths["text"].instance).toBe("String");
    expect(messages.schema.paths["date"].instance).toBe("String");
  });
});