"use client";
import { useEffect, useRef, useState } from "react";

// Share popover for the product title bar. Shows the product link with a
// copy button, plus one-tap shares to WhatsApp and Telegram (deep links —
// no SDK, no auth). Closed by Escape or an outside click, like the
// sandwich menu. Persian labels, landing-page styling.

type ShareTarget = {
  id: string;
  label: string;
  // Deep-link template; {url} and {text} are replaced with encoded values.
  href: (url: string, text: string) => string;
  // Brand-colored circle glyph (inline svg paths).
  bg: string;
  path: string;
};

const SHARE_TARGETS: ShareTarget[] = [
  {
    id: "whatsapp",
    label: "واتساپ",
    href: (url, text) =>
      `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`,
    bg: "bg-[#25D366]",
    path: "M12 2a10 10 0 0 0-8.6 15.1L2 22l5.1-1.3A10 10 0 1 0 12 2Zm5.6 14.1c-.2.7-1.3 1.3-1.9 1.4-.5.1-1.1.1-1.8-.1-.4-.1-1-.3-1.7-.6-2.9-1.3-4.8-4.2-5-4.4-.1-.2-1.2-1.6-1.2-3s.7-2.1 1-2.4c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5s.8 1.9.8 2c.1.1.1.3 0 .4-.1.2-.1.3-.3.5l-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.3.1.5.1.7-.1.2-.2.8-.9 1-1.2.2-.3.4-.3.7-.2l2 1c.3.1.5.2.6.4 0 .1 0 .7-.3 1.4Z",
  },
  {
    id: "telegram",
    label: "تلگرام",
    href: (url, text) =>
      `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`,
    bg: "bg-[#229ED9]",
    path: "M21.9 4.3 18.7 19c-.2 1-.8 1.2-1.7.8l-4.6-3.4-2.2 2.1c-.3.3-.5.5-.9.5l.3-4.6L18 6.5c.4-.3-.1-.5-.6-.2L6.9 13.1 2.4 11.7c-1-.3-1-1 .2-1.4l17.8-6.9c.8-.3 1.6.2 1.5 1Z",
  },
];

export default function ShareButton({
  title,
}: {
  // Product title — the text shared alongside the link.
  title: string;
}) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  // The shareable URL — absolute, so it works when pasted anywhere.
  const shareUrl =
    typeof window !== "undefined" ? window.location.href : "";
  const shareText = title || "مشاهده این محصول";

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard can be denied (permissions/insecure context) — the link
      // is still visible and selectable in the field below.
    }
  };

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        aria-label="اشتراک‌گذاری محصول"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#111] flex items-center justify-center hover:bg-black transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fcb800]/60"
      >
        {/* share-nodes glyph, white on the dark chip like the navbar icons */}
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="white"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="18" cy="5" r="3" />
          <circle cx="6" cy="12" r="3" />
          <circle cx="18" cy="19" r="3" />
          <path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
        </svg>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="اشتراک‌گذاری"
          dir="rtl"
          className="absolute top-12 left-0 z-50 w-64 rounded-xl border border-[#eee] bg-white shadow-lg p-4"
        >
          <div className="text-xs font-bold text-[#888] mb-2">
            اشتراک‌گذاری محصول
          </div>

          {/* the link, selectable + copy button */}
          <div className="flex items-center gap-2">
            <input
              readOnly
              value={shareUrl}
              dir="ltr"
              aria-label="لینک محصول"
              onFocus={(e) => e.target.select()}
              className="w-full min-w-0 rounded-md border border-[#eee] bg-[#fafafa] px-2 py-1.5 text-xs text-[#555] outline-none focus:border-[#fcb800]"
            />
            <button
              type="button"
              onClick={copyLink}
              className="shrink-0 rounded-md bg-[#111] text-white text-xs font-bold px-3 py-1.5 hover:bg-black transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fcb800]/60"
            >
              {copied ? "کپی شد!" : "کپی"}
            </button>
          </div>

          {/* app deep-links */}
          <div className="mt-3 flex gap-3">
            {SHARE_TARGETS.map((target) => (
              <a
                key={target.id}
                href={target.href(shareUrl, shareText)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col items-center gap-1 group"
              >
                <span
                  className={`w-10 h-10 rounded-full ${target.bg} flex items-center justify-center group-hover:scale-110 transition-transform`}
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="white"
                    aria-hidden="true"
                  >
                    <path d={target.path} />
                  </svg>
                </span>
                <span className="text-[11px] font-semibold text-[#555] group-hover:text-[#b8860b] transition-colors">
                  {target.label}
                </span>
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}