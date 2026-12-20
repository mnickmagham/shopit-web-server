import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import Route from "@/components/Route";
import { clearUser } from "@/store/user";
import { clearWishlist } from "@/store/wishlist";
import Cookies from "js-cookie";
import Link from "next/link";
import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { AccountInfoPanel, OrdersPanel } from "./DashboardPanels";
import { Avatar } from "./Avatar";
import { mockOrders } from "../tools/dashboardData";

type Panel = "dashboard" | "orders" | "account";

export const ProfileInfo = () => {
  const dispatch = useDispatch();
  const user = useSelector((state: { user: any }) => state.user);
  const [panel, setPanel] = useState<Panel>("dashboard");

  const logout = () => {
    dispatch(clearUser());
    dispatch(clearWishlist());
    Cookies.remove("session");
  };

  const menuButton = (id: Panel, label: string) => (
    <button
      className={`border-b border-[#d1d1d1] px-4 py-2 text-start text-[#222] hover:bg-[#f0f0f0] transition-colors ${
        panel === id ? "bg-[#fcb800] font-bold" : ""
      }`}
      onClick={() => setPanel(id)}
    >
      {label}
    </button>
  );

  const displayName = user.moreInfo?.name || user.name || user.email;

  return (
    <div className="bg-[#fff] font-yekan">
      <Navbar />
      <Route />
      <div
        className="flex w-full sm:w-4/5 mx-auto p-10 text-[#111] mb-20 flex-col items-center"
        dir="rtl"
      >
        <div className="w-full">
          <div className="flex items-center gap-6 mb-10">
            <Avatar />
            <div className="flex flex-col gap-1">
              <div className="font-bold text-lg text-[#111]">
                سلام {displayName}!
              </div>
            </div>
          </div>
        </div>
        <div className="w-full p-4 flex flex-col md:flex-row gap-y-8 font-semibold text-[#222] gap-20">
          <div className="flex flex-col font-bold text-sm bg-[#f6f6f6] border border-[#d1d1d1] rounded-md w-full sm:max-w-[300px] h-fit overflow-hidden">
            {menuButton("dashboard", "پیشخوان")}
            {menuButton("orders", "سفارش ها")}
            {menuButton("account", "جزئیات حساب")}
            <Link
              href="/tickets"
              className="border-b border-[#d1d1d1] px-4 py-2 text-start text-[#222] hover:bg-[#f0f0f0] transition-colors block"
            >
              پشتیبانی
            </Link>
            <button
              className="border-b border-[#d1d1d1] px-4 py-2 text-start text-[#222] hover:bg-[#f0f0f0] transition-colors"
              onClick={logout}
            >
              خروج
            </button>
          </div>
          <div className="flex-1 text-[#222]">
            {panel === "dashboard" && <Dashboard />}
            {panel === "orders" && (
              <div className="flex flex-col gap-4">
                <OrdersPanel />
                <div className="text-sm text-[#555]">
                  مجموع {mockOrders.length} سفارش
                </div>
              </div>
            )}
            {panel === "account" && <AccountInfoPanel email={user.email} />}
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

const Dashboard = () => (
  <div className="flex flex-col gap-4">
    <div className="text-sm leading-7 text-[#222]">
      از طریق پیشخوان حساب کاربری‌تان، می‌توانید سفارش‌های اخیرتان را مشاهده،
      جزئیات حساب کاربری و کلمه عبور خود را ویرایش کنید.
    </div>
  </div>
);