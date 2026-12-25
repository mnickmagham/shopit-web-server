"use client";
import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { setCategory, setPage } from "@/store/productsList";
import { useRouter, useSearchParams } from "next/navigation";
import {
  topCategoryLabel,
  fetchTopCategories,
  type TopCategory,
} from "@/lib/categories";

// Sidebar categories — real data from the public top-categories endpoint
// (the old hardcoded English list was a fourth fiction dataset). Persian
// labels via the shared map; clicking a category updates the URL
// (?category=), which is the single source of truth — UrlCategorySeed and
// the fetch effect both read from it. "همه محصولات" clears the filter.
// Sole importer: app/products/page.tsx.
export default function Categories() {
  const dispatch = useDispatch();
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeCategory = searchParams?.get("category") ?? "";
  const activeSearch = searchParams?.get("search") ?? "";

  const [categories, setCategories] = useState<TopCategory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const result = await fetchTopCategories(12);
      if (cancelled) return;
      if (Array.isArray(result)) setCategories(result);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // URL is the source of truth: one place writes it, everything else reads.
  const selectCategory = (name: string) => {
    const params = new URLSearchParams();
    if (name) params.set("category", name);
    if (activeSearch) params.set("search", activeSearch);
    const query = params.toString();
    router.push(query ? `/products?${query}` : "/products");
    dispatch(setCategory(name));
    dispatch(setPage(1));
  };

  return (
    <div
      className="bg-[#f8f8f8] rounded-xl p-4 flex flex-col gap-1 text-sm font-semibold"
      dir="rtl"
    >
      <div className="text-lg text-[#111] font-bold mb-3">دسته‌بندی‌ها</div>

      <button
        type="button"
        onClick={() => selectCategory("")}
        className={`text-right px-3 py-2 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fcb800]/60 ${
          activeCategory === ""
            ? "bg-[#fcb800] text-black"
            : "text-[#555] hover:bg-white hover:text-black"
        }`}
      >
        همه محصولات
      </button>

      {loading && (
        <div className="px-3 py-2 text-[#888] animate-pulse">
          در حال بارگذاری...
        </div>
      )}

      {!loading &&
        categories.map((category) => {
          const active = activeCategory === category._id;
          return (
            <button
              key={category._id}
              type="button"
              onClick={() => selectCategory(category._id)}
              aria-current={active ? "true" : undefined}
              className={`flex items-center justify-between gap-2 text-right px-3 py-2 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fcb800]/60 ${
                active
                  ? "bg-[#fcb800] text-black"
                  : "text-[#555] hover:bg-white hover:text-black"
              }`}
            >
              <span>{topCategoryLabel(category)}</span>
              <span
                className={`text-xs tabular-nums ${
                  active ? "text-black/60" : "text-[#aaa]"
                }`}
              >
                {category.productCount.toLocaleString("fa-IR")}
              </span>
            </button>
          );
        })}
    </div>
  );
}