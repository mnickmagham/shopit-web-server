"use client";
import { useState } from "react";

// Mock subscription: no backend behind this yet. The email is validated
// locally and the UI flips to a success state so the flow feels real;
// nothing is stored or sent anywhere.
export default function Newsletter() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError("ایمیل معتبر وارد کنید");
      return;
    }
    setError("");
    setSubscribed(true);
  };

  return (
    <div className="flex flex-col gap-2">
      <h2 className="font-bold text-xl">خبرنامه</h2>
      {subscribed ? (
        <p
          className="text-sm font-semibold text-[#1a7f37]"
          role="status"
          aria-live="polite"
        >
          با موفقیت ثبت شدید! 🎉
        </p>
      ) : (
        <form className="flex flex-col gap-2" onSubmit={handleSubmit} noValidate>
          <label htmlFor="newsletter-email" className="sr-only">
            ایمیل
          </label>
          <input
            id="newsletter-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="ایمیل"
            className="w-full p-2 rounded-md border-2 border-gray-300"
          />
          {error && (
            <p className="text-sm text-[#b42323]" role="alert">
              {error}
            </p>
          )}
          <button
            type="submit"
            className="w-full bg-[#fcb800] text-white p-2 rounded-md"
          >
            اشتراک
          </button>
        </form>
      )}
    </div>
  );
}