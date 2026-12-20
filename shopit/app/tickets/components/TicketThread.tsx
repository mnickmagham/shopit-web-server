"use client";

import { useEffect, useRef, useState } from "react";
import {
  Ticket,
  handleGetTicket,
  handleMarkRead,
  handleSendMessage,
} from "../tools/handleTicketRequests";

// input: token, ticketId, onBack
// One thread view: full messages, a composer, and the unread flag cleared
// once on open (the backend refuses sends on closed tickets with 409, which
// we surface instead of disabling the input — the server is the authority).
export const TicketThread = ({
  token,
  ticketId,
  onBack,
}: {
  token: string;
  ticketId: string;
  onBack: () => void;
}) => {
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [error, setError] = useState("");
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const messagesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    (async () => {
      const res = await handleGetTicket(token, ticketId);
      if ("error" in res) {
        setError(res.error);
        return;
      }
      setTicket(res.ticket);
      // Opening the thread means reading it — clear our own badge. Admin
      // keeps its unread flag; only userUnread is ours to clear.
      if (res.ticket.userUnread) {
        const read = await handleMarkRead(token, ticketId);
        if (!("error" in read)) setTicket(read.ticket);
      }
    })();
  }, [token, ticketId]);

  // Scroll only the message box, never the page: scrollIntoView walks every
  // scrollable ancestor and would drag the whole document to the bottom on
  // every send. Setting scrollTop on the container itself is scoped.
  useEffect(() => {
    const el = messagesRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [ticket?.messages.length]);

  const send = async () => {
    if (!ticket || sending) return;
    setSending(true);
    const res = await handleSendMessage(token, ticketId, text);
    setSending(false);
    if ("error" in res) {
      setError(res.error);
      return;
    }
    setError("");
    setText("");
    setTicket(res.ticket);
  };

  if (error && !ticket) {
    return (
      <div className="flex flex-col gap-4">
        <button
          type="button"
          className="text-sm font-bold text-[#555] hover:text-black"
          onClick={onBack}
        >
          → بازگشت به تیکت‌ها
        </button>
        <div className="text-red-600 font-semibold">{error}</div>
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="text-[#555] p-8 text-center">در حال بارگذاری...</div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          className="text-sm font-bold text-[#555] hover:text-black"
          onClick={onBack}
        >
          → بازگشت به تیکت‌ها
        </button>
        <span
          className={`text-xs font-bold px-3 py-1 rounded-full ${
            ticket.status === "open"
              ? "bg-[#e8f5e9] text-[#2e7d32]"
              : "bg-[#f0f0f0] text-[#888]"
          }`}
        >
          {ticket.status === "open" ? "باز" : "بسته شده"}
        </span>
      </div>

      <div className="font-bold text-lg text-[#111]">{ticket.subject}</div>

      <div
        ref={messagesRef}
        className="flex flex-col gap-3 bg-[#fafaf9] border border-[#d1d1d1] rounded-md p-4 max-h-[420px] overflow-y-auto"
      >
        {ticket.messages.map((m, i) => (
          <div
            key={i}
            className={`max-w-[80%] rounded-lg px-4 py-2 break-words ${
              m.sender === "user"
                ? "self-end bg-[#fff3d1] text-[#222] border border-[#f5e3ac]"
                : "self-start bg-[#eef2f6] text-[#222] border border-[#dde5ed]"
            }`}
          >
            <div
              className={`text-[11px] mb-1 ${
                m.sender === "user" ? "text-[#9a7b1f]" : "text-[#7a8794]"
              }`}
            >
              {m.sender === "user" ? "شما" : "پشتیبانی"}
            </div>
            <div className="text-sm leading-6 whitespace-pre-wrap">{m.text}</div>
          </div>
        ))}
      </div>

      {ticket.status === "open" ? (
        <div className="flex gap-3 items-end">
          <textarea
            rows={2}
            maxLength={2000}
            className="flex-1 px-3 py-2 bg-white border border-[#d1d1d1] rounded-md outline-none focus:border-[#fcb800] transition-colors resize-y"
            placeholder="پاسخ خود را بنویسید..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
          />
          <button
            type="button"
            disabled={sending || text.trim() === ""}
            className={`h-11 px-6 rounded-md font-bold transition-colors ${
              sending || text.trim() === ""
                ? "bg-[#d1d1d1] text-[#888] cursor-not-allowed"
                : "bg-[#fcb800] text-black hover:bg-[#e5a700]"
            }`}
            onClick={send}
          >
            ارسال
          </button>
        </div>
      ) : (
        <div className="text-sm text-[#888] bg-[#f0f0f0] rounded-md px-4 py-3">
          این تیکت بسته شده است. برای گفتگوی مجدد می‌توانید تیکت جدیدی بسازید.
        </div>
      )}

      {error && ticket && (
        <div className="text-[13px] font-semibold text-red-600" role="alert">
          {error}
        </div>
      )}
    </div>
  );
};