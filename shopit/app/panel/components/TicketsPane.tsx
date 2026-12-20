"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Ticket,
  fetchAdminTicket,
  fetchAdminTickets,
  markAdminTicketRead,
  sendAdminTicketMessage,
  setAdminTicketStatus,
} from "@/lib/adminTickets";

// The tickets tab: filter bar + ticket list on the right, thread view with
// a composer and open/close control on the left. Mirrors InventoryPane's
// load/error idiom: "unauthorized" surfaces a retry, "connection" a reload
// hint — a network blip never reads as a dead session.

const inputClass =
  "h-11 px-3 bg-white border border-[#d9d9d9] rounded-md text-[#222] outline-none focus:border-[#fcb800] focus:ring-1 focus:ring-[#fcb800]/40 transition-colors";

type StatusFilter = "all" | "open" | "closed";

function statusOf(t: Ticket): { label: string; className: string } {
  return t.status === "open"
    ? { label: "باز", className: "bg-[#e3f2e8] text-[#1e7a45]" }
    : { label: "بسته شده", className: "bg-[#e8e8ed] text-[#4a4a55]" };
}

const formatDate = (iso: string) => {
  if (!iso) return "";
  try {
    return new Intl.DateTimeFormat("fa-IR", {
      dateStyle: "short",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return "";
  }
};

export function TicketsPane() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<"connection" | "unauthorized" | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [threadLoading, setThreadLoading] = useState(false);
  const [threadError, setThreadError] = useState("");
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [actionError, setActionError] = useState("");

  const messagesRef = useRef<HTMLDivElement>(null);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const load = useCallback(
    async (status: StatusFilter, unread: boolean, s: string) => {
      setLoading(true);
      const res = await fetchAdminTickets({
        status: status === "all" ? undefined : status,
        unreadOnly: unread || undefined,
        search: s.trim() || undefined,
      });
      if ("error" in res) {
        setLoadError(res.error);
      } else {
        setLoadError(null);
        setTickets(res.tickets);
      }
      setLoading(false);
    },
    []
  );

  useEffect(() => {
    load(statusFilter, unreadOnly, search);
  }, [statusFilter, unreadOnly, load]);

  // Debounced search, same idiom as InventoryPane.
  const onSearchChange = (value: string) => {
    setSearch(value);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(
      () => load(statusFilter, unreadOnly, value),
      350
    );
  };

  const openTicket = useCallback(async (id: string) => {
    setSelectedId(id);
    setThreadLoading(true);
    setThreadError("");
    setActionError("");
    const res = await fetchAdminTicket(id);
    setThreadLoading(false);
    if ("error" in res) {
      setThreadError(
        res.error === "unauthorized"
          ? "نشست مدیریتی معتبر نیست. لطفاً دوباره وارد شوید."
          : "خطا در دریافت تیکت."
      );
      return;
    }
    setTicket(res.ticket);
    // Opening means reading — clear the admin badge; the user keeps theirs.
    if (res.ticket.adminUnread) {
      const read = await markAdminTicketRead(id);
      if (!("error" in read)) setTicket(read.ticket);
      setTickets((prev) =>
        prev.map((t) => (t._id === id ? { ...t, adminUnread: false } : t))
      );
    }
  }, []);

  // Scroll only the message box, never the page (scrollIntoView drags the
  // whole document down — the bug we fixed on the user side).
  useEffect(() => {
    const el = messagesRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [ticket?.messages.length]);

  const send = async () => {
    if (!ticket || sending || text.trim() === "") return;
    setSending(true);
    setActionError("");
    const res = await sendAdminTicketMessage(ticket._id, text);
    setSending(false);
    if ("error" in res) {
      setActionError(typeof res.error === "string" ? res.error : "خطا در ارسال پیام.");
      return;
    }
    setText("");
    setTicket(res.ticket);
    setTickets((prev) => prev.map((t) => (t._id === res.ticket._id ? res.ticket : t)));
  };

  const toggleStatus = async () => {
    if (!ticket) return;
    setActionError("");
    const next = ticket.status === "open" ? "closed" : "open";
    const res = await setAdminTicketStatus(ticket._id, next);
    if ("error" in res) {
      setActionError("خطا در تغییر وضعیت تیکت.");
      return;
    }
    setTicket(res.ticket);
    setTickets((prev) => prev.map((t) => (t._id === res.ticket._id ? res.ticket : t)));
  };

  if (loadError) {
    return (
      <section className="bg-white border border-[#d1d1d1] rounded-md p-10 text-center">
        <p className="text-sm text-[#777] mb-4">
          {loadError === "unauthorized"
            ? "نشست مدیریتی معتبر نیست. لطفاً دوباره وارد شوید."
            : "خطا در برقراری ارتباط با سرور."}
        </p>
        <button
          type="button"
          onClick={() => load(statusFilter, unreadOnly, search)}
          className="h-10 px-6 rounded-md font-bold bg-[#fcb800] text-[#16181d] hover:bg-[#e5a700] transition-colors"
        >
          تلاش دوباره
        </button>
      </section>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Filter bar */}
      <section className="bg-white border border-[#d1d1d1] rounded-md p-4 flex flex-wrap items-center gap-3">
        <input
          type="text"
          placeholder="جستجو در موضوع یا شناسه کاربر..."
          className={`${inputClass} flex-1 min-w-[200px]`}
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
        />
        <div className="flex items-center gap-1 bg-[#f7f7f8] rounded-md p-1">
          {(["all", "open", "closed"] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded text-sm font-semibold transition-colors ${
                statusFilter === s
                  ? "bg-[#fcb800] text-[#16181d]"
                  : "text-[#777] hover:text-[#222]"
              }`}
            >
              {s === "all" ? "همه" : s === "open" ? "باز" : "بسته"}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm text-[#555] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={unreadOnly}
            onChange={(e) => setUnreadOnly(e.target.checked)}
            className="w-4 h-4 accent-[#fcb800]"
          />
          فقط خوانده‌نشده‌ها
        </label>
      </section>

      <div className="flex flex-col lg:flex-row gap-4 items-start">
        {/* List */}
        <section className="w-full lg:w-[340px] shrink-0 bg-white border border-[#d1d1d1] rounded-md overflow-hidden">
          <div className="px-4 py-3 border-b border-[#eee] flex items-center justify-between">
            <h2 className="font-semibold text-[#222] text-sm">تیکت‌ها</h2>
            <span className="text-xs text-[#999]">{tickets.length} مورد</span>
          </div>
          {loading ? (
            <div className="p-8 text-center text-sm text-[#999]">در حال بارگذاری...</div>
          ) : tickets.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#999]">
              تیکتی مطابق این فیلترها نیست.
            </div>
          ) : (
            <ul className="divide-y divide-[#f3f3f3] max-h-[520px] overflow-y-auto">
              {tickets.map((t) => {
                const status = statusOf(t);
                const last = t.messages[t.messages.length - 1];
                return (
                  <li key={t._id}>
                    <button
                      type="button"
                      onClick={() => openTicket(t._id)}
                      className={`w-full text-start px-4 py-3 hover:bg-[#fafafa] transition-colors ${
                        selectedId === t._id ? "bg-[#fff9e8]" : ""
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="flex items-center gap-1.5 min-w-0">
                          {t.adminUnread && (
                            <span className="w-2 h-2 rounded-full bg-[#fcb800] shrink-0" />
                          )}
                          <span className="font-semibold text-sm text-[#222] truncate">
                            {t.subject}
                          </span>
                        </span>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${status.className}`}
                        >
                          {status.label}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-[#999] truncate" dir="ltr">
                          {t.userId}
                        </span>
                        <span className="text-[11px] text-[#bbb] shrink-0">
                          {formatDate(t.lastMessageAt)}
                        </span>
                      </div>
                      {last && (
                        <div className="text-xs text-[#777] truncate mt-1">
                          {last.sender === "admin" ? "پاسخ شما: " : ""}
                          {last.text}
                        </div>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Thread */}
        <section className="flex-1 w-full bg-white border border-[#d1d1d1] rounded-md overflow-hidden">
          {!selectedId ? (
            <div className="p-14 text-center text-sm text-[#999]">
              یک تیکت را از فهرست انتخاب کنید.
            </div>
          ) : threadLoading ? (
            <div className="p-14 text-center text-sm text-[#999]">در حال بارگذاری...</div>
          ) : threadError ? (
            <div className="p-14 text-center text-sm text-[#b42323]">{threadError}</div>
          ) : ticket ? (
            <div className="flex flex-col">
              <div className="px-5 py-4 border-b border-[#eee] flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-semibold text-[#222] truncate">{ticket.subject}</div>
                  <div className="text-xs text-[#999] mt-0.5" dir="ltr">
                    {ticket.userId}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`text-xs font-semibold px-2.5 py-1 rounded-full ${statusOf(ticket).className}`}
                  >
                    {statusOf(ticket).label}
                  </span>
                  <button
                    type="button"
                    onClick={toggleStatus}
                    className="text-xs font-semibold px-3 py-1.5 rounded-md border border-[#d9d9d9] text-[#555] hover:bg-[#f7f7f8] transition-colors"
                  >
                    {ticket.status === "open" ? "بستن تیکت" : "باز کردن تیکت"}
                  </button>
                </div>
              </div>

              <div
                ref={messagesRef}
                className="flex flex-col gap-3 p-5 max-h-[380px] overflow-y-auto bg-[#fafaf9]"
              >
                {ticket.messages.map((m, i) => (
                  <div
                    key={i}
                    className={`max-w-[80%] rounded-lg px-4 py-2 break-words ${
                      m.sender === "admin"
                        ? "self-end bg-[#fff3d1] text-[#222] border border-[#f5e3ac]"
                        : "self-start bg-[#eef2f6] text-[#222] border border-[#dde5ed]"
                    }`}
                  >
                    <div
                      className={`text-[11px] mb-1 ${
                        m.sender === "admin" ? "text-[#9a7b1f]" : "text-[#7a8794]"
                      }`}
                    >
                      {m.sender === "admin" ? "پشتیبانی (شما)" : m.senderName}
                    </div>
                    <div className="text-sm leading-6 whitespace-pre-wrap">{m.text}</div>
                  </div>
                ))}
              </div>

              {ticket.status === "open" ? (
                <div className="p-4 border-t border-[#eee] flex gap-3 items-end">
                  <textarea
                    rows={2}
                    maxLength={2000}
                    placeholder="پاسخ پشتیبانی..."
                    className="flex-1 px-3 py-2 bg-white border border-[#d9d9d9] rounded-md text-[#222] outline-none focus:border-[#fcb800] focus:ring-1 focus:ring-[#fcb800]/40 transition-colors resize-y"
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
                        ? "bg-[#e8e8ed] text-[#999] cursor-not-allowed"
                        : "bg-[#fcb800] text-[#16181d] hover:bg-[#e5a700]"
                    }`}
                    onClick={send}
                  >
                    ارسال
                  </button>
                </div>
              ) : (
                <div className="p-4 border-t border-[#eee] text-sm text-[#999] bg-[#fafafa]">
                  این تیکت بسته شده است. با «باز کردن تیکت» دوباره فعالش کنید.
                </div>
              )}

              {actionError && (
                <div className="px-4 pb-4 text-[13px] font-semibold text-[#b42323]" role="alert">
                  {actionError}
                </div>
              )}
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}