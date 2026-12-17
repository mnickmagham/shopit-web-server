"use client";

import { useEffect, useState } from "react";
import { AdminSignIn } from "@/components/AdminSignIn";
import { handleAdminSession, handleAdminSignout } from "@/lib/adminSession";
import { SalesPane, EmptyPane } from "./components/PanelPanes";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

// /panel — the admin surface. The route being obscure is not the security
// boundary: every admin API call carries a token signed with a random
// per-login key held in the server's memory, which no customer secret can
// produce. This page only decides whether to show the signin form or the
// panel body.
// No customer state is read here on purpose — Redux holds no admin concept,
// so admin data can never leak into the storefront user state.

const TABS = [
  { key: "sales", label: "فروش" },
  { key: "inventory", label: "موجودی" },
  { key: "tickets", label: "تیکت‌ها" },
  { key: "calendar", label: "تقویم" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

export default function Panel() {
  const [checking, setChecking] = useState(true);
  const [admin, setAdmin] = useState<string | null>(null);
  const [tab, setTab] = useState<TabKey>("sales");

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
    <div dir="rtl" className="bg-[#f1f1f1] min-h-screen">
      <Navbar />
      <div className="max-w-[850px] mx-auto px-4 sm:px-6 pt-8 pb-16">
        {/* The island: the one distinctive element of the admin surface —
            dark chrome (same family as the signin card) floating over the
            light page, holding the brand, the tabs and the way out. */}
        <div className="bg-[#16181d] rounded-[28px] shadow-lg px-5 py-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="text-white font-bold whitespace-nowrap">
            پنل مدیریت
          </div>
          <nav
            aria-label="بخش‌های پنل"
            className="flex items-center gap-1 overflow-x-auto"
          >
            {TABS.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                aria-current={tab === key ? "page" : undefined}
                className={`px-4 py-1.5 rounded-full text-sm font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fcb800]/60 ${
                  tab === key
                    ? "bg-[#fcb800] text-[#16181d]"
                    : "text-[#aab0ba] hover:text-white"
                }`}
              >
                {label}
              </button>
            ))}
          </nav>
          <div className="ms-auto flex items-center gap-3">
            <span className="hidden sm:block text-[13px] text-[#8b8f98] whitespace-nowrap">
              {admin}
            </span>
            <button
              type="button"
              onClick={signOut}
              className="px-1 rounded text-[13px] font-semibold text-[#ff9b9b] hover:text-white transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fcb800]/60"
            >
              خروج
            </button>
          </div>
        </div>

        <main role="tabpanel" className="mt-6">
          {tab === "sales" && <SalesPane />}
          {tab === "inventory" && (
            <EmptyPane
              title="موجودی"
              text="موجودی کالاها و وضعیت انبار به‌زودی این‌جا نمایش داده می‌شود."
            />
          )}
          {tab === "tickets" && (
            <EmptyPane
              title="تیکت‌ها"
              text="تیکت‌های پشتیبانی کاربران به‌زودی این‌جا مدیریت می‌شوند."
            />
          )}
          {tab === "calendar" && (
            <EmptyPane
              title="تقویم"
              text="تقویم سفارش‌ها و رویدادها به‌زودی این‌جا نمایش داده می‌شود."
            />
          )}
        </main>
      </div>
      <Footer />
    </div>
  );
}