import { formatPrice } from "@/app/cart/tools/handleCartRequests";

// Price row with stock status. The old version printed the raw price
// number ("435 تومان") — now formatted with thousands separators like
// every other price on the site, and it renders the hot-offers discount
// (struck-through original + discounted price) when one is active.
export default function ProductPrice({
  price,
  available,
  discountPercent = 0,
}: {
  price: number;
  available: boolean;
  discountPercent?: number;
}) {
  const hasDiscount = discountPercent > 0 && discountPercent <= 90;
  const discounted = hasDiscount
    ? Math.round(price * (1 - discountPercent / 100))
    : price;

  return (
    <div className="flex justify-between items-center border-b border-[#eee] pb-4">
      <div className="flex items-baseline gap-3">
        {hasDiscount ? (
          <>
            <span className="text-sm text-[#999] line-through" dir="ltr">
              {formatPrice(price)}
            </span>
            <span className="text-2xl font-bold text-[#111]" dir="ltr">
              {formatPrice(discounted)}{" "}
              <span className="text-sm font-semibold">تومان</span>
            </span>
            <span className="text-xs font-bold bg-[#fcb800] text-black rounded-full px-2 py-0.5">
              {discountPercent.toLocaleString("fa-IR")}٪ تخفیف
            </span>
          </>
        ) : (
          <span className="text-2xl font-bold text-[#111]" dir="ltr">
            {formatPrice(price)}{" "}
            <span className="text-sm font-semibold">تومان</span>
          </span>
        )}
      </div>
      <div
        className={`text-sm font-semibold ${
          available ? "text-[#00a881]" : "text-red-500"
        }`}
      >
        {available ? "موجود" : "ناموجود"}
      </div>
    </div>
  );
}