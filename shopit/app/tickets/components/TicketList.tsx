"use client";

import { Ticket } from "../tools/handleTicketRequests";

// input: tickets, onSelect(id), onNew
// List rows: subject, status pill, last-message preview, unread badge.
// The userUnread flag is OUR badge (the other side has something new) —
// adminUnread belongs to the admin panel and is never shown here.
export const TicketList = ({
  tickets,
  onSelect,
  onNew,
}: {
  tickets: Ticket[];
  onSelect: (id: string) => void;
  onNew: () => void;
}) => {
  const lastMessage = (t: Ticket) =>
    t.messages.length > 0 ? t.messages[t.messages.length - 1].text : "";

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

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="font-bold text-lg text-[#111]">تیکت‌های من</div>
        <button
          type="button"
          className="h-10 px-5 rounded-md font-bold bg-[#fcb800] text-black hover:bg-[#e5a700] transition-colors"
          onClick={onNew}
        >
          تیکت جدید
        </button>
      </div>

      {tickets.length === 0 ? (
        <div className="text-[#555] bg-[#f6f6f6] border border-[#d1d1d1] rounded-md p-8 text-center">
          هنوز تیکتی ندارید. با زدن «تیکت جدید» با ما در تماس باشید.
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {tickets.map((t) => (
            <button
              key={t._id}
              type="button"
              className={`flex items-center justify-between gap-4 text-start bg-[#fff] border rounded-md px-4 py-3 hover:bg-[#f6f6f6] transition-colors ${
                t.userUnread ? "border-[#fcb800]" : "border-[#d1d1d1]"
              }`}
              onClick={() => onSelect(t._id)}
            >
              <div className="flex flex-col gap-1 min-w-0">
                <div className="flex items-center gap-2">
                  {t.userUnread && (
                    <span className="w-2 h-2 rounded-full bg-[#fcb800] shrink-0" />
                  )}
                  <span className="font-bold text-[#111] truncate">
                    {t.subject}
                  </span>
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                      t.status === "open"
                        ? "bg-[#e8f5e9] text-[#2e7d32]"
                        : "bg-[#f0f0f0] text-[#888]"
                    }`}
                  >
                    {t.status === "open" ? "باز" : "بسته"}
                  </span>
                </div>
                <div className="text-sm text-[#888] truncate">
                  {lastMessage(t)}
                </div>
              </div>
              <div className="text-[11px] text-[#aaa] shrink-0">
                {formatDate(t.lastMessageAt)}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};