import { CartProduct, formatPrice } from "../tools/handleCartRequests";

// input: items (products joined with their cart lines)
// The summary card — sticky on desktop like a real checkout rail. Checkout
// and coupon are deliberately absent: no order API exists yet, and a button
// that does nothing is a lie. When checkout lands, it goes here with this
// total already computed.
export default function Payment({
  items,
}: {
  items: { product: CartProduct; quantity: number }[];
}) {
  const total = items.reduce((acc, { product, quantity }) => {
    const line = Number(product.price) * quantity;
    return acc + (Number.isFinite(line) ? line : 0);
  }, 0);
  const units = items.reduce((acc, { quantity }) => acc + quantity, 0);

  return (
    <section className="w-full lg:w-80 shrink-0 bg-white border border-[#d1d1d1] rounded-md p-5 lg:sticky lg:top-24">
      <h2 className="font-bold text-[#222] mb-4">خلاصه سبد</h2>
      <div className="flex justify-between text-sm text-[#777] mb-2">
        <span>تعداد اقلام</span>
        <span dir="ltr">{formatPrice(units)}</span>
      </div>
      <div className="flex justify-between text-sm text-[#777] pb-3 border-b border-[#f0f0f0] mb-3">
        <span>جمع کل</span>
        <span dir="ltr">
          {formatPrice(total)} تومان
        </span>
      </div>
      <div className="flex justify-between items-center mb-5">
        <span className="font-bold text-[#222]">مبلغ نهایی</span>
        <span dir="ltr" className="font-bold text-lg text-[#b42323]">
          {formatPrice(total)} تومان
        </span>
      </div>
      <div className="text-[11px] text-[#999] leading-5">
        ثبت سفارش و پرداخت به‌زودی به این سبد اضافه می‌شود.
      </div>
    </section>
  );
}