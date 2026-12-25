"use client";
import { useDispatch, useSelector } from "react-redux";
import { setPage } from "@/store/productsList";

// Pagination with windowing: at most ~7 buttons (first, last, current ±2,
// ellipses), Persian numerals, hidden entirely when there's a single
// page — the old version rendered "۱ از ۰" on empty results and would
// grow to 100 buttons on a big catalog. Page changes scroll to the top
// of the grid so you're not left staring at nothing.
// Sole importer: app/products/page.tsx.
export default function PageBtn() {
  const dispatch = useDispatch();
  const page = useSelector((state: any) => state.productsList.page);
  const totalPages = useSelector((state: any) => state.productsList.totalPages);

  if (!totalPages || totalPages <= 1) return null;

  const goTo = (target: number) => {
    dispatch(setPage(target));
    // Bring the grid back into view — pagination at the bottom of a
    // long list is invisible otherwise.
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Windowed page numbers: current ±2, clamped, with ellipsis markers.
  const pages: (number | "…")[] = [];
  const start = Math.max(1, page - 2);
  const end = Math.min(totalPages, page + 2);
  if (start > 1) pages.push(1);
  if (start > 2) pages.push("…");
  for (let i = start; i <= end; i++) pages.push(i);
  if (end < totalPages - 1) pages.push("…");
  if (end < totalPages) pages.push(totalPages);

  return (
    <div className="flex justify-center items-center gap-2 mt-8" dir="rtl">
      <button
        type="button"
        aria-label="صفحه قبل"
        disabled={page <= 1}
        onClick={() => goTo(page - 1)}
        className="px-4 py-2 rounded-lg bg-[#111] text-white text-sm font-bold hover:bg-black transition-colors disabled:opacity-30 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fcb800]/60"
      >
        قبلی
      </button>

      {pages.map((p, i) =>
        p === "…" ? (
          <span key={`e${i}`} className="text-[#aaa] px-1">
            …
          </span>
        ) : (
          <button
            key={p}
            type="button"
            aria-label={`صفحه ${p}`}
            aria-current={p === page ? "page" : undefined}
            onClick={() => goTo(p)}
            className={`w-9 h-9 rounded-lg text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fcb800]/60 ${
              p === page
                ? "bg-[#fcb800] text-black"
                : "bg-white border border-[#eee] text-[#555] hover:border-[#fcb800]"
            }`}
          >
            {p.toLocaleString("fa-IR")}
          </button>
        )
      )}

      <button
        type="button"
        aria-label="صفحه بعد"
        disabled={page >= totalPages}
        onClick={() => goTo(page + 1)}
        className="px-4 py-2 rounded-lg bg-[#111] text-white text-sm font-bold hover:bg-black transition-colors disabled:opacity-30 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fcb800]/60"
      >
        بعدی
      </button>
    </div>
  );
}