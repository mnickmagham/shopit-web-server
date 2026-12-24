"use client";
import React from "react";
import Navbar from "@/components/Navbar";
import Route from "@/components/Route";
const ProductsList = React.lazy(() => import("./components/ProductsList"));
import Categories from "./components/Categories";
import Filters from "./components/Filters";
import { Suspense } from "react";
import SkeletonLoader from "./components/SkeletonLoader";
import PageBtn from "./components/PageBtn";
import TopBar from "./components/TopBar";
// Reads ?category= from the URL once on mount and seeds the Redux filter —
// entry point for the landing page's "best categories" cards. The lazy
// ProductsList below needs the Suspense boundary, which useSearchParams
// forces inside this route, so the URL read lives in its own small client
// component instead of poisoning the whole page.
import { UrlCategorySeed } from "./components/UrlCategorySeed";

export default function Products() {
  return (
    <div className="bg-[#fff] text-black min-h-[85vh]">
      <Navbar />
      <Route />
      <UrlCategorySeed />
      <div className="flex w-full md:w-4/5 mx-auto p-8" dir="rtl">
        <div className="w-1/4 flex-col gap-8 hidden md:flex">
          <Categories />
          <Filters />
        </div>
        <div className="w-full md:w-3/4 flex flex-col sm:px-8">
          <TopBar />
          <Suspense fallback={<SkeletonLoader />}>
            <ProductsList />
          </Suspense>
          <PageBtn />
        </div>
      </div>
    </div>
  );
}
