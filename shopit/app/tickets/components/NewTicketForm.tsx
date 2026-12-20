"use client";

import { useState } from "react";
import { handleCreateTicket } from "../tools/handleCreateTicket";
import { Ticket } from "../tools/handleTicketRequests";

// input: token, onCreated(ticket)
// The form owns its own error/saving state (local, like AdminSignIn) — a
// failed create must never leave the page in a broken state.
export const NewTicketForm = ({
  token,
  onCreated,
  onCancel,
}: {
  token: string;
  onCreated: (ticket: Ticket) => void;
  onCancel: () => void;
}) => {
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    setError("");
    setSaving(true);
    const res = await handleCreateTicket(token, subject, message);
    setSaving(false);
    if ("error" in res) {
      setError(res.error);
      return;
    }
    onCreated(res.ticket);
  };

  return (
    <div className="flex flex-col gap-4 bg-[#f6f6f6] border border-[#d1d1d1] rounded-md p-6">
      <div className="font-bold text-[#111]">تیکت جدید</div>

      <label className="flex flex-col gap-1.5">
        <span className="text-sm text-[#555]">موضوع</span>
        <input
          type="text"
          maxLength={120}
          className="h-11 px-3 bg-white border border-[#d1d1d1] rounded-md outline-none focus:border-[#fcb800] transition-colors"
          placeholder="مثال: سفارشم نرسیده"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
        />
      </label>

      <label className="flex flex-col gap-1.5">
        <span className="text-sm text-[#555]">پیام</span>
        <textarea
          maxLength={2000}
          rows={5}
          className="px-3 py-2 bg-white border border-[#d1d1d1] rounded-md outline-none focus:border-[#fcb800] transition-colors resize-y"
          placeholder="مشکل خود را توضیح دهید..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
      </label>

      <div
        className="min-h-6 text-[13px] font-semibold text-red-600"
        role="alert"
      >
        {error}
      </div>

      <div className="flex gap-3">
        <button
          type="button"
          disabled={saving}
          className={`h-11 px-6 rounded-md font-bold transition-colors ${
            saving
              ? "bg-[#d1d1d1] text-[#888] cursor-not-allowed"
              : "bg-[#fcb800] text-black hover:bg-[#e5a700]"
          }`}
          onClick={submit}
        >
          {saving ? "در حال ارسال..." : "ارسال"}
        </button>
        <button
          type="button"
          className="h-11 px-6 rounded-md font-bold text-[#555] hover:bg-[#e8e8e8] transition-colors"
          onClick={onCancel}
        >
          انصراف
        </button>
      </div>
    </div>
  );
};