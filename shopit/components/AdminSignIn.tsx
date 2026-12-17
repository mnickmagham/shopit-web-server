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
    <div className="w-full max-w-[400px] bg-white rounded-md p-8 border border-[#d1d1d1]">
      <div className="font-semibold text-lg mb-10 text-center">
        ورود به پنل مدیریت
      </div>
      <input
        type="text"
        className="w-full h-14 mb-6 p-4 border border-[#d9d9d9]"
        placeholder="نام کاربری"
        onChange={(e) => setUsername(e.target.value)}
      />
      <div className="flex items-center mb-4">
        <input
          type={showPassword ? "text" : "password"}
          className="w-full h-14 p-4 border border-[#d9d9d9]"
          placeholder="رمز عبور"
          onChange={(e) => setPassword(e.target.value)}
        />
      </div>
      <div className="mb-4 text-center font-semibold text-red-500 min-h-6">
        {error && <div className="text-red-500">{error}</div>}
      </div>
      <button
        className={`w-full h-14 font-semibold bg-[#fcb800] text-lg ${
          isLoading ? "bg-gray-300" : ""
        }`}
        onClick={handleLogin}
      >
        {isLoading ? "در حال ارسال..." : "ورود"}
      </button>
    </div>
  );
};