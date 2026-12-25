"use client";
import Image from "next/image";
import SandwichSvg from "@/svg/sandwich.svg";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { topCategoryLabel, fetchTopCategories, type TopCategory } from "@/lib/categories";

// Categories menu for the navbar. Real categories from the public
// top-categories endpoint (ranked by 30-day sales), fetched lazily the
// first time the menu opens. Entries are plain links to
// /products?category=<name> — the products page seeds its filter from the
// URL (UrlCategorySeed), so no Redux dispatching lives here.
//
// Display order is grouped, not by sales: electronics family first, then
// fashion — related things sit next to each other.
//
// Accessibility: the trigger is a labelled button with aria-expanded;
// the panel is a role="menu" list closed by Escape or an outside click;
// stable keys are the category names themselves.

// Grouped display order — mirrors CATEGORY_LABELS' arrangement in
// lib/categories.ts. Unknown categories sink to the bottom, keeping
// sales order among themselves.
const GROUP_ORDER = [
  "electronics",
  "phones",
  "tablets",
  "computers",
  "audio",
  "wearables",
  "gaming",
  "accessories",
  "fashion",
  "tops",
  "bottoms",
  "outerwear",
];

const byGroupOrder = (a: TopCategory, b: TopCategory): number => {
  const ia = GROUP_ORDER.indexOf(a._id.toLowerCase());
  const ib = GROUP_ORDER.indexOf(b._id.toLowerCase());
  return (ia === -1 ? GROUP_ORDER.length : ia) - (ib === -1 ? GROUP_ORDER.length : ib);
};
export default function SandwichMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const [categories, setCategories] = useState<TopCategory[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // SSR guard: the portal target (document.body) only exists in the browser.
  const [mounted, setMounted] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const fetchedRef = useRef(false);

  useEffect(() => setMounted(true), []);

  // Lazy fetch: one request the first time the menu opens, never again.
  useEffect(() => {
    if (!isOpen || fetchedRef.current) return;
    fetchedRef.current = true;
    setLoading(true);
    (async () => {
      const result = await fetchTopCategories(12);
      if (Array.isArray(result)) setCategories(result);
      else setError(result.error);
      setLoading(false);
    })();
  }, [isOpen]);

  // Escape closes and returns focus to the trigger; a click outside both
  // the trigger and the (ported) panel closes silently. The panel lives
  // in document.body on mobile, so rootRef alone is not enough — the
  // Both panel nodes are tracked — the inline dropdown and the portaled
  // mobile sheet are separate DOM trees.
  const panelRef = useRef<HTMLDivElement>(null);
  const mobilePanelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (rootRef.current?.contains(target)) return;
      if (panelRef.current?.contains(target)) return;
      if (mobilePanelRef.current?.contains(target)) return;
      setIsOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [isOpen]);

  // The menu body, shared by the mobile portal sheet and the desktop
  // dropdown. Loading/error/empty states and the grouped category links.
  const panelContent = (
    <>
      <div className="px-4 pb-2 text-xs font-bold text-[#888]">
        دسته‌بندی‌ها
      </div>

      {loading && (
        <div className="px-4 py-3 text-sm text-[#888]">در حال بارگذاری...</div>
      )}

      {error && !loading && (
        <div className="px-4 py-3 text-sm text-red-500">{error}</div>
      )}

      {!loading && !error && categories.length === 0 && (
        <div className="px-4 py-3 text-sm text-[#888]">
          هنوز دسته‌بندی‌ای ثبت نشده است.
        </div>
      )}

      {!loading &&
        !error &&
        [...categories].sort(byGroupOrder).map((category) => (
          <Link
            key={category._id}
            role="menuitem"
            href={`/products?category=${encodeURIComponent(category._id)}`}
            onClick={() => setIsOpen(false)}
            className="flex items-center justify-between gap-2 px-4 py-2.5 text-sm font-semibold text-[#333] hover:bg-[#fffbf0] hover:text-[#b8860b] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fcb800]/60"
          >
            <span>{topCategoryLabel(category)}</span>
            <span className="text-xs text-[#aaa] tabular-nums">
              {category.productCount.toLocaleString("fa-IR")}
            </span>
          </Link>
        ))}
    </>
  );

  return (
    <div className="relative" ref={rootRef}>
      {/* trigger styled like the search submit: dark round chip, white
          hamburger bars inverted out of the svg, gold-family focus ring */}
      <button
        ref={triggerRef}
        type="button"
        aria-label="دسته‌بندی‌ها"
        aria-expanded={isOpen}
        aria-haspopup="menu"
        onClick={() => setIsOpen((open) => !open)}
        className="shrink-0 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#111] flex items-center justify-center hover:bg-black transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/50"
      >
        {/* the source svg is dark-on-transparent; invert() lifts it to
            white for the dark chip. Size matches the search field. */}
        <Image
          src={SandwichSvg}
          alt=""
          width={18}
          height={18}
          className="invert"
        />
      </button>

      {/* overflow-y-auto with an overlay scrollbar: the track only
          appears while the list actually scrolls (or on hover), so it
          stays invisible on tall desktops and small laptops alike.
          Mobile: rendered through a portal into document.body as a
          full-width sheet pinned under the navbar — an in-tree fixed
          panel was swallowed by ancestor stacking/clipping (invisible
          at narrow widths). sm+: the small dropdown anchored under the
          trigger, inline as before. */}
      {/* Desktop: the anchored dropdown, inline — always rendered (it's
          CSS-hidden below sm, so mobile never sees it). Mobile: the
          portal sheet below, the only rendering visible under sm. Both
          share panelContent. */}
      {isOpen && (
        <div
          ref={panelRef}
          role="menu"
          dir="rtl"
          className="hidden sm:block absolute top-12 left-0 z-50 w-56 max-h-[70vh] overflow-y-auto rounded-xl border border-[#eee] bg-white shadow-lg py-2"
        >
          {panelContent}
        </div>
      )}
      {isOpen &&
        mounted &&
        createPortal(
          <div
            ref={mobilePanelRef}
            role="menu"
            dir="rtl"
            className="sm:hidden fixed inset-x-3 z-[60] max-h-[70vh] overflow-y-auto [scrollbar-width:thin] [scrollbar-color:transparent_transparent] hover:[scrollbar-color:#ddd_transparent] rounded-xl border border-[#eee] bg-white shadow-lg py-2"
            style={{ top: triggerRef.current ? triggerRef.current.getBoundingClientRect().bottom + 8 : 104 }}
          >
            {panelContent}
          </div>,
          document.body
        )}
    </div>
  );
}