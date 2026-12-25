"use client";
import Image from "next/image";
import CompareSvg from "@/svg/compare.svg";
import { setNotice } from "@/store/ui";
import { useDispatch } from "react-redux";

// Compare is a mock for now — no compare feature exists yet. Per product
// decision it stays a visible, styled chip that says so honestly instead
// of dying silently: clicking explains it's coming. Persian label, not
// the English "Compare" placeholder.
export default function CompareBtn() {
  const dispatch = useDispatch();

  return (
    <button
      type="button"
      onClick={() =>
        dispatch(setNotice("قابلیت مقایسه به‌زودی اضافه می‌شود"))
      }
      className="flex flex-col items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fcb800]/60 rounded-md p-1"
      title="به‌زودی"
    >
      <Image src={CompareSvg} alt="" width={20} height={20} />
      <div className="text-xs font-semibold text-[#555]">مقایسه</div>
    </button>
  );
}