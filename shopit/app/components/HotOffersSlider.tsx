"use client";
import { useEffect, useState } from "react";
import axios from "axios";
import Link from "next/link";
import { formatPrice } from "../cart/tools/handleCartRequests";

type HotOffer = {
  _id: string;
  title: string;
  price: number;
  pictureUrls: string[];
  discountPercent: number;
  discountEndsAt: string | null;
  finalPrice: number;
};

// Persian digits for the discount badge and remaining-days chip.
const toFaDigits = (value: number | string) =>
  String(value).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);

const MS_PER_DAY = 24 * 60 * 60 * 1000;

// "پیشنهاد شگفت‌انگیز" — active discounts from /api/products/hot-offers.
// 2×2 tile grid inside the same card shell as TopSellers (p-5, matching
// header), tiles kept compact so the section lines up with its neighbour.
export default function HotOffersSlider() {
  const [offers, setOffers] = useState<HotOffer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;
        const res = await axios.post(`${baseUrl}/api/products/hot-offers`, {
          // 4 tiles measured to end level with the most-sellers card
          // beside it (4×114px tiles + gaps ≈ the sellers' 5 compact rows).
          limit: 4,
        });
        if (!cancelled) setOffers(res.data.products ?? []);
      } catch {
        if (!cancelled) setError("خطا در برقراری ارتباط");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const remainingDays = (endsAt: string | null) => {
    if (!endsAt) return null;
    const days = Math.ceil((new Date(endsAt).getTime() - Date.now()) / MS_PER_DAY);
    return days > 0 ? days : null;
  };

  return (
    <div
      className="w-full h-full rounded-xl border border-[#eee] bg-white p-5 flex flex-col gap-4 self-stretch"
      dir="rtl"
    >
      {/* header mirrors TopSellers: title + small label, border-b */}
      <div className="flex items-center justify-between border-b border-[#eee] pb-3">
        <h3 className="text-xl font-bold text-[#111]">پیشنهاد شگفت‌انگیز</h3>
        <span className="badge-shine text-[11px] font-bold text-white bg-gradient-to-l from-[#e11d48] to-[#f43f5e] rounded-full px-3 py-1 shadow-sm shadow-[#e11d48]/40">
          تخفیف ویژه
        </span>
      </div>

      {loading && (
        <div className="text-sm text-[#888] py-8 text-center">
          در حال بارگذاری...
        </div>
      )}

      {error && !loading && (
        <div className="text-sm text-red-500 py-8 text-center">{error}</div>
      )}

      {!loading && !error && offers.length === 0 && (
        <div className="text-sm text-[#888] py-8 text-center">
          در حال حاضر تخفیف فعالی وجود ندارد.
        </div>
      )}

      {/* single-column tiles — square pictures, compact type below */}
      <div className="grid grid-cols-1 gap-3">
        {offers.map((offer) => {
          const days = remainingDays(offer.discountEndsAt);
          return (
            <Link
              key={offer._id}
              href={`/products/${offer._id}`}
              className="group relative rounded-lg border border-[#f0f0f0] p-2 flex gap-3 hover:border-[#fcb800] hover:shadow-sm transition-colors"
            >
              {/* square picture with the shiny percent badge draped over its corner */}
              <div className="relative shrink-0 w-[88px] h-[88px] rounded-md overflow-hidden bg-[#fafafa]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={offer.pictureUrls[0] || ""}
                  alt={offer.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                />
                <span className="badge-shine absolute top-1.5 right-1.5 z-10 text-[10px] font-bold text-white bg-gradient-to-l from-[#e11d48] to-[#f43f5e] rounded-md px-2 py-0.5 shadow-md shadow-[#e11d48]/50">
 ٪{toFaDigits(offer.discountPercent)}
                </span>
              </div>

              {/* title + prices beside the picture */}
              <div className="min-w-0 flex-1 flex flex-col justify-center gap-1.5 py-1">
                <div className="text-sm font-semibold text-[#222] truncate group-hover:text-[#b8860b] transition-colors">
                  {offer.title}
                </div>
                <div className="flex items-center gap-2 flex-wrap" dir="ltr">
                  <span className="text-[11px] text-[#aaa] line-through">
                    {formatPrice(offer.price)}
                  </span>
                  <span className="text-sm font-bold text-[#e11d48]">
                    {formatPrice(offer.finalPrice)}
                  </span>
                  <span className="text-[10px] text-[#888]" dir="rtl">
                    تومان
                  </span>
                </div>
                {days !== null && (
                  <span className="w-fit text-[10px] font-semibold text-[#9a6b00] bg-[#fff8e6] border border-[#fcb800]/40 rounded-full px-2 py-0.5" dir="rtl">
                    {toFaDigits(days)} روز مانده
                  </span>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}