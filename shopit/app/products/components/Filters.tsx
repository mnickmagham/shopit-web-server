"use client";
import { setNotice } from "@/store/ui";
import { useDispatch } from "react-redux";

// The old Filters panel was pure theater: brand checkboxes for brands
// that don't exist in the data model, a price slider with no state, and
// a filter button with no handler. Per product decision it stays as an
// honest "coming soon" card — visible, styled, and saying the truth
// instead of pretending to filter. Real filtering lives in the category
// sidebar, the navbar search, and the sort dropdown.
// Sole importer: app/products/page.tsx.
export default function Filters() {
  const dispatch = useDispatch();

  return (
    <div
      className="bg-[#f8f8f8] rounded-xl p-4 flex flex-col gap-3"
      dir="rtl"
    >
      <div className="text-lg text-[#111] font-bold">فیلترهای بیشتر</div>
      <p className="text-sm text-[#888] leading-7">
        فیلتر بر اساس برند، قیمت و رنگ به‌زودی این‌جا فعال می‌شود.
      </p>
      <button
        type="button"
        onClick={() =>
          dispatch(setNotice("فیلترهای بیشتر به‌زودی اضافه می‌شوند"))
        }
        className="bg-[#fcb800] text-black px-4 py-2 rounded-md w-full hover:bg-[#f0ad00] transition-colors text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111]/40"
      >
        فیلتر
      </button>
    </div>
  );
}