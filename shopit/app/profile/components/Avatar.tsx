"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import ProfileIcon from "@/svg/profile.svg";

const STORAGE_KEY = "profile-avatar";

export const Avatar = () => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [avatar, setAvatar] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setAvatar(saved);
    } catch {
      // localStorage unavailable (SSR / private mode) — keep default avatar
    }
  }, []);

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      setAvatar(result);
      try {
        localStorage.setItem(STORAGE_KEY, result);
      } catch {
        // quota exceeded or unavailable — avatar stays in memory for this session
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        className="group relative w-24 h-24 rounded-full overflow-hidden bg-[#f0f0f0] border-2 border-[#d1d1d1] hover:border-[#fcb800] transition-colors"
        aria-label="تغییر عکس پروفایل"
      >
        {avatar ? (
          <Image src={avatar} alt="عکس پروفایل" fill className="object-cover" />
        ) : (
          <Image
            src={ProfileIcon}
            alt="عکس پیش‌فرض"
            width={48}
            height={48}
            className="object-contain m-4"
          />
        )}
        <span className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs">
          تغییر عکس
        </span>
      </button>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          handleFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <span className="text-xs text-[#666]">برای تغییر عکس کلیک کنید</span>
    </div>
  );
};