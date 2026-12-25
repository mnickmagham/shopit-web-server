"use client";
import Navbar from "@/components/Navbar";
import Route from "@/components/Route";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useSelector } from "react-redux";

import getProduct, { type ProductData } from "./tools/getProduct";
import AddToWishlistBtn from "./components/AddToWishlistBtn";
import AddToCartBtn from "./components/AddToCartBtn";
import QuantityInput from "./components/QuantityInput";
import CompareBtn from "./components/ComapreBtn";
import ProductTitle from "./components/ProductTitle";
import ProductImage from "./components/ProductImage";
import ProductPrice from "./components/ProductPrice";
import ProductOptions from "./components/ProductOptions";
import SectionsBtn from "./components/SectionsBtn";
import ProductId from "./components/ProductId";
import ProductDescription from "./components/ProductDescription";
import ProductInfo from "./components/ProductInfo";
import ProductComments from "./components/ProductComments";
import ProductSkeleton from "./components/ProductSkeleton";

type Section = "description" | "info" | "comments";

export default function Product() {
  const params = useParams();
  const productId = typeof params?.id === "string" ? params.id : "";

  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [fetchError, setFetchError] = useState(false);
  const [product, setProduct] = useState<ProductData | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [section, setSection] = useState<Section>("description");

  useEffect(() => {
    if (!productId) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setNotFound(false);
      setFetchError(false);
      const result = await getProduct(productId);
      if (cancelled) return;
      if (result === "not-found") setNotFound(true);
      else if (result === "error") setFetchError(true);
      else setProduct(result);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [productId]);

  // 404: the product doesn't exist (or is hidden) — hand the visitor to
  // the site-wide not-found treatment instead of an empty shell.
  if (notFound) {
    return (
      <div className="bg-white min-h-screen">
        <Navbar />
        <Route />
        <div
          className="w-full md:w-4/5 mx-auto flex flex-col items-center text-center py-24 px-4"
          dir="rtl"
        >
          <div className="text-7xl font-extrabold text-[#fcb800] leading-none">
            ۴۰۴
          </div>
          <h1 className="mt-6 text-2xl font-bold text-[#111]">
            این محصول پیدا نشد
          </h1>
          <p className="mt-3 text-sm text-[#666]">
            ممکن است این محصول حذف یا پنهان شده باشد.
          </p>
          <Link
            href="/products"
            className="mt-8 rounded-md bg-[#111] text-white text-sm font-bold px-6 py-2.5 hover:bg-black transition-colors"
          >
            مشاهده محصولات
          </Link>
        </div>
      </div>
    );
  }

  // Network failure — retryable, unlike a 404.
  if (fetchError) {
    return (
      <div className="bg-white min-h-screen">
        <Navbar />
        <Route />
        <div
          className="w-full md:w-4/5 mx-auto flex flex-col items-center text-center py-24 px-4"
          dir="rtl"
        >
          <h1 className="text-2xl font-bold text-[#111]">
            خطا در برقراری ارتباط با سرور
          </h1>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-8 rounded-md bg-[#111] text-white text-sm font-bold px-6 py-2.5 hover:bg-black transition-colors"
          >
            تلاش مجدد
          </button>
        </div>
      </div>
    );
  }

  if (loading || !product) {
    return (
      <div className="bg-white min-h-screen">
        <Navbar />
        <Route />
        <ProductSkeleton />
      </div>
    );
  }

  return (
    <div className="bg-white text-black min-h-[85vh]">
      <Navbar />
      <Route />
      <div className="w-full md:w-4/5 mx-auto mt-14" dir="rtl">
        <ProductTitle title={product.title} />

        <div className="flex flex-col md:flex-row gap-4 mb-10">
          <ProductImage images={product.pictureUrls} title={product.title} />

          <div className="w-full md:w-1/2 flex flex-col gap-4 p-4 sm:p-8">
            <ProductPrice
              price={product.price}
              available={product.available > 0}
              discountPercent={product.discountPercent ?? 0}
            />
            <ProductOptions options={product.options} />

            <div className="flex flex-col xl:flex-row items-center gap-4 sm:gap-6 border-b border-[#eee] pb-4">
              <QuantityInput
                quantity={quantity}
                setQuantity={setQuantity}
                max={product.available}
              />
              <AddToCartBtn productId={productId} quantity={quantity} />
              <div className="flex items-center gap-6 p-2">
                <AddToWishlistBtn productId={productId} />
                <CompareBtn />
              </div>
            </div>

            <ProductId
              categories={product.categories}
              id={product.id}
              tags={product.tags}
            />
          </div>
        </div>

        <SectionsBtn section={section} setSection={setSection} />

        {section === "description" && (
          <ProductDescription
            description={product.description}
            image={product.pictureUrls[0]}
          />
        )}
        {section === "info" && <ProductInfo info={product.info} />}
        {section === "comments" && (
          <ProductComments
            comments={product.comments}
            title={product.title}
          />
        )}
      </div>
    </div>
  );
}