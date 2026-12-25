"use client";
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";

// Global transient-message toast. Reads ui.notice (set with setNotice,
// which stamps a 3-second expiry) and shows it bottom-center until the
// clock runs out. Rendered once by the Navbar so every page gets it
// without each component wiring its own timer — the old per-component
// setTimeout approach died with the component that set it.
export default function NoticeToast() {
  const notice = useSelector((state: any) => state.ui.notice);
  const expiresAt = useSelector((state: any) => state.ui.noticeExpiresAt);
  const [, forceTick] = useState(0);

  // Re-render when the expiry passes so the toast disappears on time
  // even without any further dispatch.
  useEffect(() => {
    if (!notice || !expiresAt) return;
    const remaining = expiresAt - Date.now();
    if (remaining <= 0) return;
    const timer = setTimeout(() => forceTick((t) => t + 1), remaining);
    return () => clearTimeout(timer);
  }, [notice, expiresAt]);

  if (!notice || !expiresAt || Date.now() >= expiresAt) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[70] px-5 py-3 rounded-full bg-[#111] text-white text-sm font-semibold shadow-lg"
      dir="rtl"
    >
      {notice}
    </div>
  );
}