import Link from "next/link";

// Brand lockup: solid filled bag (svg/logo.svg) + wordmark on a dark
// slab — the final letter in brand gold so the two-letter name reads as
// a designed mark instead of typed text. The dark chip mirrors the
// panel's chrome and the coupon card's black-on-gold contrast.
import Image from "next/image";
import LogoSvg from "@/svg/logo.svg";

export default function Logo() {
  return (
    <Link
      href="/"
      aria-label="بخرش — صفحه اصلی"
      className="group inline-flex items-center gap-2.5"
    >
      <Image
        src={LogoSvg}
        alt=""
        width={28}
        height={28}
        className="shrink-0 group-hover:scale-110 transition-transform duration-200"
        priority
      />
      {/* the slab: dark rounded pill. The word is ONE text node — splitting
          a Persian word across spans breaks RTL shaping/ordering and allows
          mid-word line breaks. The gold "ش" is a separate offset layer
          behind the full dark word, peeking out under its left edge like an
          offset print shadow. */}
      <span className="relative inline-block bg-[#111] rounded-lg px-3 py-1 group-hover:bg-black transition-colors">
        <span
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center text-[22px] font-extrabold leading-none text-[#fcb800] translate-x-[1.5px] translate-y-[1.5px]"
        >
          بخرش
        </span>
        <span
          dir="rtl"
          className="relative block text-[22px] font-extrabold leading-none text-white"
        >
          بخرش
        </span>
      </span>
    </Link>
  );
}