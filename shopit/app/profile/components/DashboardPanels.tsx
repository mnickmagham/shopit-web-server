"use client";
import Image from "next/image";
import { useState } from "react";
import EyeIcon from "@/svg/eye.svg";
import { mockOrders } from "../tools/dashboardData";

const statusStyles: Record<string, string> = {
  "تحویل شده": "bg-green-100 text-green-700",
  "ارسال شده": "bg-blue-100 text-blue-700",
  "در حال پردازش": "bg-yellow-100 text-yellow-700",
  "لغو شده": "bg-red-100 text-red-700",
};

export const OrdersPanel = () => {
  const [expanded, setExpanded] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-4 w-full">
      <h3 className="font-bold text-lg text-[#111]">سفارش‌های من</h3>
      {mockOrders.length === 0 && (
        <div className="text-sm text-[#555]">سفارشی ثبت نشده است.</div>
      )}
      {mockOrders.map((order) => (
        <div
          key={order.id}
          className="border border-[#d1d1d1] rounded-md overflow-hidden"
        >
          <div className="flex items-center justify-between gap-4 bg-[#f6f6f6] px-4 py-3">
            <div className="flex items-center gap-4 text-sm text-[#222]">
              <span className="font-mono" dir="ltr">
                #{order.id}
              </span>
              <span className="text-[#555]">{order.date}</span>
              <span
                className={`px-2 py-1 rounded-full text-xs font-semibold ${
                  statusStyles[order.status] ?? "bg-gray-100 text-gray-700"
                }`}
              >
                {order.status}
              </span>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-sm font-semibold text-[#111]">
                {order.total.toLocaleString("fa-IR")} تومان
              </span>
              <button
                type="button"
                onClick={() =>
                  setExpanded(expanded === order.id ? null : order.id)
                }
                aria-label={
                  expanded === order.id ? "بستن جزئیات" : "مشاهده جزئیات"
                }
                className="p-1"
              >
                <Image
                  src={EyeIcon}
                  alt=""
                  width={20}
                  height={20}
                  className="w-5 h-5"
                />
              </button>
            </div>
          </div>
          {expanded === order.id && (
            <table className="w-full text-sm text-[#222]">
              <thead className="bg-[#fafafa] text-[#555] text-xs">
                <tr>
                  <th className="text-start px-4 py-2">محصول</th>
                  <th className="text-center px-4 py-2">تعداد</th>
                  <th className="text-end px-4 py-2">قیمت</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item, i) => (
                  <tr key={`${order.id}-${i}`} className="border-t">
                    <td className="px-4 py-2">{item.title}</td>
                    <td className="px-4 py-2 text-center">{item.quantity}</td>
                    <td className="px-4 py-2 text-end">
                      {item.price.toLocaleString("fa-IR")} تومان
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ))}
    </div>
  );
};

export const AccountInfoPanel = ({ email }: { email: string }) => {
  const [form, setForm] = useState({
    name: "",
    lastName: "",
    email,
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [message, setMessage] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const update =
    (field: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const save = () => {
    if (form.newPassword && form.newPassword !== form.confirmPassword) {
      setMessage("رمز عبور جدید و تکرار آن یکسان نیست.");
      return;
    }
    setMessage("اطلاعات حساب ذخیره شد.");
  };

  return (
    <div className="flex flex-col gap-4 w-full max-w-md">
      <h3 className="font-bold text-lg text-[#111]">جزئیات حساب</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <input
          value={form.name}
          onChange={update("name")}
          placeholder="نام"
          className="h-12 p-3 border border-[#d1d1d1] rounded-md text-[#111] text-sm"
        />
        <input
          value={form.lastName}
          onChange={update("lastName")}
          placeholder="نام خانوادگی"
          className="h-12 p-3 border border-[#d1d1d1] rounded-md text-[#111] text-sm"
        />
        <input
          value={form.email}
          onChange={update("email")}
          placeholder="ایمیل"
          dir="rtl"
          className="h-12 p-3 border border-[#d1d1d1] rounded-md text-[#111] text-sm sm:col-span-2"
        />
        <div className="sm:col-span-2 relative">
          <input
            value={form.currentPassword}
            onChange={update("currentPassword")}
            type={showPassword ? "text" : "password"}
            placeholder="رمز عبور فعلی"
            dir="rtl"
            className="w-full h-12 p-3 border border-[#d1d1d1] rounded-md text-[#111] text-sm"
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute left-3 top-1/2 -translate-y-1/2 p-1"
            aria-label="نمایش رمز"
          >
            <Image
              src={EyeIcon}
              alt=""
              width={20}
              height={20}
              className="w-5 h-5"
            />
          </button>
        </div>
        <input
          value={form.newPassword}
          onChange={update("newPassword")}
          type="password"
          placeholder="رمز عبور جدید"
          dir="rtl"
          className="h-12 p-3 border border-[#d1d1d1] rounded-md text-[#111] text-sm"
        />
        <input
          value={form.confirmPassword}
          onChange={update("confirmPassword")}
          type="password"
          placeholder="تکرار رمز عبور جدید"
          dir="rtl"
          className="h-12 p-3 border border-[#d1d1d1] rounded-md text-[#111] text-sm"
        />
      </div>
      {message && (
        <div
          className={`text-sm ${
            message.includes("یکسان") ? "text-red-500" : "text-green-600"
          }`}
        >
          {message}
        </div>
      )}
      <button
        type="button"
        onClick={save}
        className="w-fit h-11 px-6 font-semibold bg-[#fcb800] rounded-md text-[#111] hover:brightness-95"
      >
        ذخیره تغییرات
      </button>
    </div>
  );
};