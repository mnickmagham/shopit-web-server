"use client";
import { useEffect, useState } from "react";
import axios from "axios";
import Link from "next/link";

type TopCategory = {
  _id: string;
  productCount: number;
  soldTotal: number;
  picture: string | null;
  sampleProductId: string;
};

// Persian voice for the DB's English category names. A category missing
// here falls back to its raw DB name — better a real English word than a
// wrong translation.
const CATEGORY_LABELS: Record<string, string> = {
  Electronics: "لوازم الکترونیکی",
  Fashion: "مد و پوشاک",
  Fitness: "ورزش و سرگرمی",
  Furniture: "مبلمان",
  Appliances: "لوازم خانگی",
  Outdoor: "لوازم بیرون و کمپینگ",
  Toys: "اسباب بازی",
  Automotive: "لوازم خودرو",
  Books: "کتاب",
};

const label = (name: string) => CATEGORY_LABELS[name] ?? name;

// "برترین دسته‌های ماه" — real categories from /api/products/top-categories,
// ranked by 30-day sales. Cards link to /products?category=<name>, which the
// products page seeds into its filter (see UrlCategorySeed).
export default function BestOfTheMonth() {
  const [categories, setCategories] = useState<TopCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;
        const res = await axios.post(`${baseUrl}/api/products/top-categories`, {
          limit: 6,
        });
        if (!cancelled) setCategories(res.data.categories ?? []);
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
    <section className="w-full px-4 py-10" dir="rtl">
      {/* header: short yellow tick over the title, hairline rule trailing off */}
      <div className="flex items-center gap-4 mb-8">
        <div className="flex flex-col gap-1.5">
          <span className="block w-8 h-1 rounded-full bg-[#fcb800]" />
          <h2 className="text-2xl sm:text-3xl font-bold text-[#111]">
            برترین دسته‌های ماه
          </h2>
        </div>
        <div className="h-px flex-1 bg-[#eee]" />
      </div>

      {loading && (
        <div className="text-sm text-[#888] py-10 text-center">
          در حال بارگذاری...
        </div>
      )}

      {error && !loading && (
        <div className="text-sm text-red-500 py-10 text-center">{error}</div>
      )}

      {!loading && !error && categories.length === 0 && (
        <div className="text-sm text-[#888] py-10 text-center">
          هنوز دسته‌بندی‌ای ثبت نشده است.
        </div>
      )}

      {!loading && !error && categories.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 min-[900px]:grid-cols-6 gap-4 sm:gap-6">
          {categories.map((category) => (
            <Link
              key={category._id}
              href={`/products?category=${encodeURIComponent(category._id)}`}
              className="group flex flex-col items-center gap-3 rounded-xl border border-[#eee] bg-white p-4 sm:p-5 hover:border-[#fcb800] hover:shadow-md hover:-translate-y-1 transition-all duration-200"
            >
              {/* image sits on a warm plate; slight grow on hover gives the
                  card a breath without any JS. Products without a picture
                  fall back to the first letter of the category name. */}
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-[#fafafa] border border-[#f0f0f0] overflow-hidden flex items-center justify-center">
                {category.picture ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={category.picture}
                    alt={label(category._id)}
                    width={96}
                    height={96}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-200"
                  />
                ) : (
                  <span className="text-2xl font-bold text-[#fcb800]">
                    {label(category._id).charAt(0)}
                  </span>
                )}
              </div>
              <div className="text-sm sm:text-base font-bold text-[#333] text-center group-hover:text-[#b8860b] transition-colors">
                {label(category._id)}
              </div>
              <div className="text-xs text-[#999]">
                {category.productCount.toLocaleString("fa-IR")} کالا
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}