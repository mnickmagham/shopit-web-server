import mongoose, { Schema, Document } from "mongoose";

// A support ticket is a chat thread between one user and the admin team.
// Unread state is a pair of per-side flags (not per-message receipts): the
// UI only needs a badge, and flags keep every write O(1). Messages carry a
// senderName snapshot because admins have no User document to join against.

export type TicketSender = "user" | "admin";
export type TicketStatus = "open" | "closed";

export interface ITicketMessage {
  sender: TicketSender;
  senderName: string;
  text: string;
  date: string;
}

export interface ITicket extends Document {
  subject: string;
  userId: string;
  status: TicketStatus;
  messages: ITicketMessage[];
  userUnread: boolean;
  adminUnread: boolean;
  lastMessageAt: string;
}

const ticketSchema: Schema = new Schema<ITicket>(
  {
    subject: { type: String, required: true, trim: true },
    userId: { type: String, required: true, index: true },
    status: { type: String, enum: ["open", "closed"], default: "open" },
    messages: {
      type: [
        {
          sender: { type: String, enum: ["user", "admin"], required: true },
          senderName: { type: String, default: "" },
          text: { type: String, required: true },
          date: { type: String, required: true },
        },
      ],
      default: [],
    },
    // Each flag means "the OTHER side has something new I haven't read".
    userUnread: { type: Boolean, default: false },
    adminUnread: { type: Boolean, default: false },
    lastMessageAt: { type: String, default: "" },
  },
  { timestamps: true }
);

export default mongoose.model<ITicket>("Ticket", ticketSchema);