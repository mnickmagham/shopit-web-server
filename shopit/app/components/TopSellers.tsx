"use client";
import { useEffect, useState } from "react";
import axios from "axios";
import Link from "next/link";
import { formatPrice } from "../cart/tools/handleCartRequests";

type TopSeller = {
  _id: string;
  title: string;
  price: number;
  pictureUrls: string[];
  soldCount: number;
};

// Most-sold products of the last 30 days, fetched from the public
// /api/products/top-sellers endpoint. Styled like the landing page's other
// sections: card with a yellow accent header, RTL, Persian copy.
export default function TopSellers() {
  const [products, setProducts] = useState<TopSeller[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;
        const res = await axios.post(`${baseUrl}/api/products/top-sellers`, {
          limit: 5,
        });
        if (!cancelled) setProducts(res.data.products ?? []);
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

  return (
    <div className="w-full sm:w-1/3 h-full rounded-xl border border-[#eee] bg-white p-5 flex flex-col gap-4" dir="rtl">
      <div className="flex items-center justify-between border-b border-[#eee] pb-3">
        <h3 className="text-xl font-bold text-[#111]">پرفروش‌ترین‌ها</h3>
        <span className="text-xs text-[#888]">۳۰ روز اخیر</span>
      </div>

      {loading && (
        <div className="text-sm text-[#888] py-8 text-center">
          در حال بارگذاری...
        </div>
      )}

      {error && !loading && (
        <div className="text-sm text-red-500 py-8 text-center">{error}</div>
      )}

      {!loading && !error && products.length === 0 && (
        <div className="text-sm text-[#888] py-8 text-center">
          هنوز فروشی ثبت نشده است.
        </div>
      )}

      <ol className="flex flex-col gap-3">
        {products.map((product, index) => (
          <li key={product._id}>
            <Link
              href={`/products/${product._id}`}
              className="flex items-center gap-3 rounded-lg border border-[#f0f0f0] p-3 hover:border-[#fcb800] hover:shadow-sm transition-colors group"
            >
              {/* rank badge — 1..5, gold for the top spot */}
              <span
                className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                  index === 0
                    ? "bg-[#fcb800] text-black"
                    : "bg-[#f6f6f6] text-[#666]"
                }`}
              >
                {index + 1}
              </span>
              {/* picture */}
              <div className="shrink-0 w-14 h-14 rounded-md overflow-hidden bg-[#fafafa] border border-[#eee]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={product.pictureUrls[0] || ""}
                  alt={product.title}
                  width={56}
                  height={56}
                  className="w-full h-full object-cover"
                />
              </div>
              {/* title + price */}
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-[#222] truncate group-hover:text-[#b8860b] transition-colors">
                  {product.title}
                </div>
                <div className="text-xs text-[#888] mt-1" dir="ltr">
                  {formatPrice(product.price)} تومان
                </div>
              </div>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}