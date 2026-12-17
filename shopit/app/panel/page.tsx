"use client";

import { useEffect, useState } from "react";
import { AdminSignIn } from "@/components/AdminSignIn";
import { handleAdminSession, handleAdminSignout } from "@/lib/adminSession";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

// /panel — the admin surface. The route being obscure is not the security
// boundary: every admin API call carries a token signed with a random
// per-login key held in the server's memory, which no customer secret can
// produce. This page only decides whether to show the signin form or the
// panel body.
// No customer state is read here on purpose — Redux holds no admin concept,
// so admin data can never leak into the storefront user state.
export default function Panel() {
  const [checking, setChecking] = useState(true);
  const [admin, setAdmin] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const res = await handleAdminSession();
      if ("error" in res) {
        // The panel shows the signin form. The cookie survives a connection
        // error (handleAdminSession keeps it) so a reload retries with the
        // token still in hand; only a server-rejected session cleared it.
        setAdmin(null);
      } else {
        setAdmin(res.username);
      }
      setChecking(false);
    })();
  }, []);

  const signOut = async () => {
    // Revoke server-side first, then drop local state; handleAdminSignout
    // clears the cookie whatever the server answers.
    await handleAdminSignout();
    setAdmin(null);
  };

  if (checking) {
    return (
      <div className="bg-[#f1f1f1] min-h-screen flex items-center justify-center text-[#222]">
        <Navbar />
        <Footer />
      </div>
    );
  }

  if (!admin) {
    return (
      <div className="bg-[#f1f1f1] min-h-screen">
        <Navbar />
        <div className="flex flex-col items-center py-24">
          <AdminSignIn />
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="bg-[#f1f1f1] min-h-screen">
      <Navbar />
      <div className="flex flex-col max-w-[850px] mx-auto p-10 text-black" dir="rtl">
        <div className="flex items-center justify-between mb-10">
          <div className="font-bold text-lg">پنل مدیریت</div>
          <div className="text-sm text-[#555]">کاربر: {admin}</div>
          <button
            className="text-sm text-red-600 font-semibold"
            onClick={signOut}
          >
            خروج
          </button>
        </div>

        {/* Mock body: proves the admin session works before any admin API
            exists. Replace with real admin tools as they are built. */}
        <div className="bg-white border border-[#d1d1d1] rounded-md p-8 mb-8">
          <div className="font-semibold mb-4">وضعیت سامانه</div>
          <div className="flex gap-8">
            <div className="text-center">
              <div className="text-3xl font-bold text-[#fcb800]">
                {mockStats.orders}
              </div>
              <div className="text-sm text-[#555]">سفارش</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-[#fcb800]">
                {mockStats.products}
              </div>
              <div className="text-sm text-[#555]">محصول</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-[#fcb800]">
                {mockStats.users}
              </div>
              <div className="text-sm text-[#555]">کاربر</div>
            </div>
          </div>
        </div>

        <div className="bg-white border border-[#d1d1d1] rounded-md p-8">
          <div className="font-semibold mb-4">آخرین سفارش ها</div>
          <ul className="flex flex-col gap-3">
            {mockOrders.map((order) => (
              <li
                key={order.id}
                className="flex justify-between border-b border-[#eee] pb-2 text-sm"
              >
                <span>#{order.id}</span>
                <span className="text-[#555]">{order.customer}</span>
                <span className="font-semibold">{order.total}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <Footer />
    </div>
  );
}

// Mock data — no admin API exists yet. Replace when the endpoints land.
const mockStats = { orders: 3, products: 120, users: 8 };
const mockOrders = [
  { id: "1001", customer: "علی رضایی", total: "۱,۲۰۰,۰۰۰ تومان" },
  { id: "1002", customer: "سارا محمدی", total: "۸۵۰,۰۰۰ تومان" },
  { id: "1003", customer: "رضا کریمی", total: "۳,۴۰۰,۰۰۰ تومان" },
];