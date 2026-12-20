import Link from "next/link";

// The empty-cart state: an icon-sized cart glyph, one line of truth, and a
// way forward. A dead end with no link is a closed door.
// Importer: app/cart/page.tsx (rendered when the cart has no lines).
export default function Empty() {
  return (
    <div className="flex flex-col items-center gap-4 py-16 mb-10 text-center">
      <div
        className="w-16 h-16 rounded-full bg-[#faf6e8] flex items-center justify-center text-3xl"
        aria-hidden
      >
        🛒
      </div>
      <div className="text-xl font-bold text-[#222]">سبد خرید شما خالی است</div>
      <div className="text-sm text-[#999]">
        محصولی که دوستش دارید را به سبد اضافه کنید تا اینجا ببینیدش.
      </div>
      <Link
        href="/"
        className="h-11 px-8 rounded-md font-bold bg-[#fcb800] text-black hover:bg-[#e5a700] transition-colors flex items-center"
      >
        بازگشت به فروشگاه
      </Link>
    </div>
  );
}