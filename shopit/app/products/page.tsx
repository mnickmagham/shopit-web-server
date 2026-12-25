"use client";
import React, { Suspense } from "react";
import Navbar from "@/components/Navbar";
import Route from "@/components/Route";
const ProductsList = React.lazy(() => import("./components/ProductsList"));
import Categories from "./components/Categories";
import Filters from "./components/Filters";
import PageBtn from "./components/PageBtn";
import TopBar from "./components/TopBar";
import { UrlCategorySeed } from "./components/UrlCategorySeed";

// /products — the storefront list. The URL (?category=, ?search=, ?sort=)
// is the single source of truth: UrlCategorySeed hydrates Redux from it on
// mount, and the sidebar/TopBar write it on every change. The whole
// filter-aware subtree sits behind one Suspense boundary because
// useSearchParams (used by Categories, TopBar and the seeder) requires it
// in App Router.
export default function Products() {
  return (
    <div className="bg-white text-black min-h-[85vh]">
      <Navbar />
      <Route />
      <Suspense fallback={null}>
        <UrlCategorySeed />
        <div className="flex w-full md:w-4/5 mx-auto p-4 sm:p-8 gap-6" dir="rtl">
          <div className="w-1/4 flex-col gap-6 hidden md:flex">
            <Categories />
            <Filters />
          </div>
          <div className="w-full md:w-3/4 flex flex-col">
            <TopBar />
            <ProductsList />
            <PageBtn />
          </div>
        </div>
      </Suspense>
    </div>
  );
}