import Link from "next/link";
import Navbar from "@/components/Navbar";

// App Router 404 boundary — rendered for any unmatched route across the
// whole site. Landing-page styling: gold-tick header language, rounded
// cards, dark CTA. Persian copy, RTL.
export default function NotFound() {
  return (
    <div className="bg-white min-h-screen">
      <Navbar />
      <div
        className="w-full md:w-4/5 mx-auto flex flex-col items-center justify-center text-center py-24 px-4"
        dir="rtl"
      >
        {/* the page-loss mark: a large ۴۰۴ in the brand gold */}
        <div className="text-7xl sm:text-8xl font-extrabold text-[#fcb800] leading-none">
          ۴۰۴
        </div>
        <div className="mt-2 w-10 h-1 rounded-full bg-[#111]" />

        <h1 className="mt-6 text-2xl sm:text-3xl font-bold text-[#111]">
          این صفحه پیدا نشد
        </h1>
        <p className="mt-3 text-sm sm:text-base text-[#666] max-w-md">
          ممکن است آدرس را اشتباه وارد کرده باشید یا صفحه جابه‌جا شده باشد.
          می‌توانید به صفحه اصلی برگردید یا در محصولات جستجو کنید.
        </p>

        <div className="mt-8 flex flex-col sm:flex-row gap-3">
          <Link
            href="/"
            className="rounded-md bg-[#111] text-white text-sm font-bold px-6 py-2.5 hover:bg-black transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fcb800]/60"
          >
            بازگشت به صفحه اصلی
          </Link>
          <Link
            href="/products"
            className="rounded-md border border-[#eee] bg-white text-sm font-bold text-[#111] px-6 py-2.5 hover:border-[#fcb800] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fcb800]/60"
          >
            مشاهده محصولات
          </Link>
        </div>
      </div>
    </div>
  );
}