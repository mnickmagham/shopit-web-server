"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useDispatch, useSelector } from "react-redux";
import axios from "axios";
import {
  setProducts,
  setTotalProducts,
  setTotalPages,
} from "@/store/productsList";
import { formatPrice } from "@/app/cart/tools/handleCartRequests";

// One product as the projected storefront list returns it — the old
// interface typed fields as literal types (`title: ""`) and empty
// tuples; this mirrors the real projection (see STOREFRONT_PROJECTION
// in productsController.ts). Sole importer: app/products/page.tsx.
export interface ListProduct {
  _id: string;
  id: string;
  title: string;
  price: number;
  pictureUrls: string[];
  categories: string[];
  available: number;
  discountPercent?: number;
}

type FetchState = "loading" | "ok" | "error";

// The products grid. Filters come from the URL (?category=, ?search=)
// seeded into Redux by UrlCategorySeed; sorting is SERVER-SIDE now (the
// old client-side sort reordered only the visible page — a lie). Fetch
// failures get a retry screen and empty results get an honest message,
// instead of the old console.log-and-stare.
export default function ProductsList() {
  const dispatch = useDispatch();
  const category = useSelector((state: any) => state.productsList.category);
  const page = useSelector((state: any) => state.productsList.page);
  const limit = useSelector((state: any) => state.productsList.limit);
  const search = useSelector((state: any) => state.productsList.search);
  const sorting = useSelector((state: any) => state.ui.sorting);

  const [products, setLocalProducts] = useState<ListProduct[]>([]);
  const [state, setState] = useState<FetchState>("loading");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setState("loading");
      try {
        const res = await axios.post(
          `${process.env.NEXT_PUBLIC_BASE_URL}/api/products`,
          { category, page, limit, search, sort: sorting }
        );
        if (cancelled) return;
        const data = res.data;
        setLocalProducts(data.products ?? []);
        dispatch(setProducts(data.products ?? []));
        dispatch(setTotalPages(data.totalPages ?? 0));
        dispatch(setTotalProducts(data.totalProducts ?? 0));
        setState("ok");
      } catch {
        if (!cancelled) setState("error");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [category, page, limit, search, sorting, dispatch]);

  if (state === "loading") {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="rounded-xl border border-[#eee] p-3 animate-pulse"
          >
            <div className="w-full aspect-square rounded-lg bg-[#f5f5f5] mb-3" />
            <div className="h-4 w-3/4 rounded bg-[#f0f0f0] mb-2" />
            <div className="h-4 w-1/2 rounded bg-[#f0f0f0]" />
          </div>
        ))}
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className="py-16 text-center" dir="rtl">
        <p className="text-sm text-red-500 mb-4">
          خطا در برقراری ارتباط با سرور
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="rounded-md bg-[#111] text-white text-sm font-bold px-6 py-2.5 hover:bg-black transition-colors"
        >
          تلاش مجدد
        </button>
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="py-16 text-center" dir="rtl">
        <div className="text-4xl mb-3">🔍</div>
        <p className="text-lg font-bold text-[#111] mb-2">
          محصولی یافت نشد
        </p>
        <p className="text-sm text-[#888]">
          فیلترها یا عبارت جستجو را تغییر دهید و دوباره تلاش کنید.
        </p>
      </div>
    );
  }

  return (
    <div
      className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6"
      dir="rtl"
    >
      {products.map((product) => {
        const hasDiscount =
          (product.discountPercent ?? 0) > 0 &&
          (product.discountPercent ?? 0) <= 90;
        const discounted = hasDiscount
          ? Math.round(product.price * (1 - product.discountPercent! / 100))
          : product.price;

        return (
          <Link
            key={product._id}
            href={`/products/${product._id}`}
            className="group relative rounded-xl border border-[#eee] bg-white p-3 hover:border-[#fcb800] hover:shadow-md hover:-translate-y-1 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fcb800]/60"
          >
            {/* discount badge */}
            {hasDiscount && (
              <span className="absolute top-4 right-4 z-10 text-[11px] font-bold bg-[#fcb800] text-black rounded-full px-2 py-0.5">
                {product.discountPercent!.toLocaleString("fa-IR")}٪ تخفیف
              </span>
            )}

            <div className="w-full aspect-square rounded-lg bg-[#fafafa] overflow-hidden mb-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={product.pictureUrls[0] || ""}
                alt={product.title}
                loading="lazy"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
              />
            </div>

            <div className="text-sm font-semibold text-[#222] truncate group-hover:text-[#b8860b] transition-colors">
              {product.title}
            </div>

            <div className="mt-1 flex items-baseline gap-2">
              {hasDiscount && (
                <span className="text-xs text-[#999] line-through" dir="ltr">
                  {formatPrice(product.price)}
                </span>
              )}
              <span className="text-sm font-bold text-[#111]" dir="ltr">
                {formatPrice(discounted)}{" "}
                <span className="text-[11px] font-semibold text-[#888]">
                  تومان
                </span>
              </span>
            </div>

            {product.available <= 0 && (
              <div className="mt-1 text-[11px] font-semibold text-red-500">
                ناموجود
              </div>
            )}
          </Link>
        );
      })}
    </div>
  );
}