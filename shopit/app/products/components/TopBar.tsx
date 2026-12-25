"use client";
import LineShow from "@/svg/lineShow.svg";
import BoxShow from "@/svg/boxShow.svg";
import Image from "next/image";
import { useDispatch, useSelector } from "react-redux";
import { useRouter, useSearchParams } from "next/navigation";
import { setProductListShow, setSorting } from "@/store/ui";
import { setPage } from "@/store/productsList";

// Toolbar above the grid: active-search chip (only when a search exists —
// the old version printed نتیجه جستجو برای "" even on a clean visit),
// view toggle, and the sort dropdown. Sort changes write to the URL and
// reset to page 1, keeping the URL the single source of truth.
// Sole importer: app/products/page.tsx.
export default function TopBar() {
  const dispatch = useDispatch();
  const router = useRouter();
  const searchParams = useSearchParams();

  const totalProducts = useSelector(
    (state: any) => state.productsList.totalProducts
  );
  const search = searchParams?.get("search") ?? "";
  const show = useSelector((state: any) => state.ui.productListShow);
  const sorting = useSelector((state: any) => state.ui.sorting);

  const changeSort = (value: string) => {
    dispatch(setSorting(value));
    dispatch(setPage(1));
    const params = new URLSearchParams(searchParams?.toString());
    if (value && value !== "close") params.set("sort", value);
    else params.delete("sort");
    const query = params.toString();
    router.push(query ? `/products?${query}` : "/products");
  };

  const clearSearch = () => {
    const params = new URLSearchParams(searchParams?.toString());
    params.delete("search");
    const query = params.toString();
    router.push(query ? `/products?${query}` : "/products");
  };

  return (
    <div className="mb-6 flex flex-col gap-3" dir="rtl">
      {/* active search chip — only when there is one */}
      {search && (
        <div className="flex items-center gap-2 text-sm">
          <span className="text-[#666]">نتایج جستجو برای</span>
          <span className="inline-flex items-center gap-2 bg-[#fffbf0] border border-[#fcb800] rounded-full px-3 py-1 font-bold text-[#111]">
            «{search}»
            <button
              type="button"
              onClick={clearSearch}
              aria-label="پاک کردن جستجو"
              className="text-[#b8860b] hover:text-black transition-colors focus-visible:outline-none"
            >
              ×
            </button>
          </span>
        </div>
      )}

      <div className="flex w-full justify-between items-center bg-[#f8f8f8] rounded-xl p-3 sm:px-4 gap-3">
        {/* view toggle */}
        <div className="flex items-center gap-2">
          <div className="hidden xl:block text-sm text-[#666]">نوع نمایش</div>
          <button
            type="button"
            aria-label="نمای لیست"
            aria-pressed={show === "row"}
            onClick={() => dispatch(setProductListShow("row"))}
            className={`p-2 rounded-lg transition-colors ${
              show === "row" ? "bg-[#fcb800]" : "hover:bg-white"
            }`}
          >
            <Image src={LineShow} alt="" width={20} height={20} />
          </button>
          <button
            type="button"
            aria-label="نمای شبکه"
            aria-pressed={show === "col"}
            onClick={() => dispatch(setProductListShow("col"))}
            className={`p-2 rounded-lg transition-colors ${
              show === "col" ? "bg-[#fcb800]" : "hover:bg-white"
            }`}
          >
            <Image src={BoxShow} alt="" width={20} height={20} />
          </button>
        </div>

        {/* sort — server-side now */}
        <select
          aria-label="مرتب‌سازی"
          value={sorting}
          onChange={(e) => changeSort(e.target.value)}
          className="rounded-lg border border-[#eee] bg-white px-3 h-9 text-sm text-[#333] outline-none focus:border-[#fcb800] focus:ring-2 focus:ring-[#fcb800]/20 transition-colors"
        >
          <option value="close">مرتبط‌ترین</option>
          <option value="price-asc">ارزان‌ترین</option>
          <option value="price-desc">گران‌ترین</option>
        </select>

        <div className="hidden xl:block text-sm text-[#666]">
          {totalProducts.toLocaleString("fa-IR")} محصول
        </div>
      </div>
    </div>
  );
}