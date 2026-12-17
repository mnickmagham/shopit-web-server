"use client";

import { useState } from "react";
import { handleAdminSignin } from "@/lib/adminSession";

// Admin signin form. Shares the storefront form language (inputs, yellow
// button, error line) but nothing else. The error lives in local state
// deliberately: ui.error is a global slice shared with the storefront, so
// reading it here would show customers' stale errors to the admin (and vice
// versa) whenever the two surfaces share a browser. No setUser either — an
// admin session must never land in customer Redux state.
export const AdminSignIn = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async () => {
    setError("");
    setIsLoading(true);
    const res = await handleAdminSignin(username, password);
    setIsLoading(false);
    if ("error" in res) {
      setError(res.error);
      return;
    }
    // The panel page restores the admin session on mount; a full reload lets
    // it read the cookie the handler just set.
    window.location.reload();
  };

  return (
    // RTL is set here, not by the caller: this component reads RTL text and
    // must not depend on page-level layout to render correctly.
    <div dir="rtl" className="w-full max-w-[380px] text-[#222]">
      {/* The single distinctive move: a dark card. The storefront is light
          everywhere; the admin gate reads as the one place that is not. */}
      <div className="bg-[#16181d] rounded-lg px-8 py-10 shadow-lg">
        <div className="mb-8">
          <div className="text-white font-bold text-xl leading-snug">
            ورود به پنل مدیریت
          </div>
          <div className="text-[#8b8f98] text-sm mt-1.5">
            این بخش فقط برای مدیران سایت است
          </div>
        </div>

        <label className="block mb-4">
          <span className="block text-[13px] text-[#aab0ba] mb-1.5">
            نام کاربری
          </span>
          <input
            type="text"
            autoComplete="username"
            className="w-full h-12 px-4 bg-[#1f2329] border border-[#343941] rounded-md text-white placeholder-[#6b7280] outline-none focus:border-[#fcb800] focus:ring-1 focus:ring-[#fcb800]/40 transition-colors"
            placeholder="نام کاربری خود را وارد کنید"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </label>

        <label className="block mb-2">
          <span className="block text-[13px] text-[#aab0ba] mb-1.5">
            رمز عبور
          </span>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              className="w-full h-12 pl-11 pr-4 bg-[#1f2329] border border-[#343941] rounded-md text-white placeholder-[#6b7280] outline-none focus:border-[#fcb800] focus:ring-1 focus:ring-[#fcb800]/40 transition-colors"
              placeholder="رمز عبور"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {/* The eye already existed in state — wire it up instead of
                carrying a dead showPassword around. */}
            <button
              type="button"
              aria-label={showPassword ? "پنهان کردن رمز عبور" : "نمایش رمز عبور"}
              onClick={() => setShowPassword((v) => !v)}
              className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 text-[#8b8f98] hover:text-white transition-colors rounded"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                {showPassword ? (
                  /* eye-off */
                  <>
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                    <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
                    <line x1="1" y1="1" x2="23" y2="23" />
                  </>
                ) : (
                  /* eye */
                  <>
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </>
                )}
              </svg>
            </button>
          </div>
        </label>

        {/* Reserves its line so showing an error never shifts the button. */}
        <div className="min-h-6 mb-3 text-[13px] font-semibold text-red-400" role="alert">
          {error}
        </div>

        <button
          type="button"
          disabled={isLoading}
          className={`w-full h-12 rounded-md font-bold text-[15px] transition-colors ${
            isLoading
              ? "bg-[#3a3f47] text-[#8b8f98] cursor-not-allowed"
              : "bg-[#fcb800] text-[#16181d] hover:bg-[#e5a700]"
          }`}
          onClick={handleLogin}
        >
          {isLoading ? "در حال ورود..." : "ورود"}
        </button>
      </div>

      <p className="text-center text-[12px] text-[#8a8a8a] mt-4">
        نشست این بخش پس از ۱۸ ساعت به‌طور خودکار پایان می‌یابد
      </p>
    </div>
  );
};