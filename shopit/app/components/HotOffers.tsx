import Link from "next/link";

export default function HotOffers() {
  return (
    <div
      className="w-full flex flex-col sm:flex-row gap-4 sm:gap-8 px-4 py-8"
      dir="rtl"
    >
      {/* coupon-style first-purchase offer */}
      <div className="relative flex-1 rounded-xl border-2 border-dashed border-[#fcb800] bg-[#fffbf0] p-6 flex flex-col gap-3 overflow-hidden">
        {/* punched-hole accents on the dashed edge, like a real coupon */}
        <div className="hidden sm:block absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-white border-2 border-dashed border-[#fcb800]" />
        <div className="hidden sm:block absolute -left-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-white border-2 border-dashed border-[#fcb800]" />
        <span className="w-fit text-xs font-bold bg-[#fcb800] text-black rounded-full px-3 py-1">
          پیشنهاد أولین
        </span>
        <h3 className="text-xl sm:text-2xl font-bold text-[#111]">
          ۱۰٪ تخفیف خرید أولی شما
        </h3>
        <p className="text-sm text-[#555]">
          کد تخفیف را بردارید و در اولین خرید استفاده کنید.
        </p>
        <div className="flex items-center gap-3 flex-wrap">
          <code
            dir="ltr"
            className="font-bold tracking-widest text-[#111] bg-white border border-[#fcb800] rounded-md px-4 py-2"
          >
            SHOPIT10
          </code>
          <Link
            href="/products"
            className="text-sm font-bold bg-[#111] text-white rounded-md px-5 py-2.5 hover:bg-[#333] transition-colors"
          >
            شروع خرید
          </Link>
        </div>
      </div>

      {/* free shipping promise card */}
      <div className="flex-1 rounded-xl bg-gradient-to-l from-[#fcb800] to-[#e8890c] p-6 flex flex-col gap-3 text-black">
        <span className="w-fit text-xs font-bold bg-black/15 rounded-full px-3 py-1">
          بدون هزینه اضافه
        </span>
        <h3 className="text-xl sm:text-2xl font-bold">ارسال رایگان</h3>
        <p className="text-sm text-black/75">
          برای سفارش‌های بالای ۹۰ هزار تومان، هزینه ارسال با ما.
        </p>
        <Link
          href="/products"
          className="w-fit mt-auto text-sm font-bold bg-black text-white rounded-md px-5 py-2.5 hover:bg-[#222] transition-colors"
        >
          دیدن پیشنهادها
        </Link>
      </div>
    </div>
  );
}