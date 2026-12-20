"use client";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import Route from "@/components/Route";

import { useSelector } from "react-redux";

import ProductsList from "./components/ProductsList";
import Table from "./components/Table";

// /wishlist. Loading and error states live inside ProductsList now (the old
// page-level loading/error states were never set — dead scaffolding). The
// signed-out visitor sees their local wishlist read-only; ProductsList
// handles both branches, so the page stays a shell.
export default function Wishlist() {
  const token = useSelector((state: { user: { token: string | null } }) => state.user.token);

  return (
    <div className="bg-[#fff] text-black">
      <Navbar />
      <Route />
      <div
        className="flex flex-col gap-6 p-4 sm:p-10 w-full xl:w-4/5 mx-auto sm:mt-14 mt-4 mb-20"
        dir="rtl"
      >
        <Table />
        {!token && (
          <div className="text-center text-sm text-[#999]">
            برای مدیریت لیست علاقه مندی ها وارد حساب خود شوید.
          </div>
        )}
        <ProductsList />
      </div>
      <Footer />
    </div>
  );
}