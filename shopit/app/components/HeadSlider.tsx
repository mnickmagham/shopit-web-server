"use client";
import { Swiper, SwiperSlide } from "swiper/react";
import { Pagination, Autoplay } from "swiper/modules";
import "swiper/css";
import "swiper/css/pagination";
import Link from "next/link";

type Float = {
  // position + size + shape as tailwind classes, placed by hand per slide
  cls: string;
};

type Slide = {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  cta: { label: string; href: string };
  bg: string;
  accent: string;
  // scattered CSS shapes behind the text, each hand-placed
  floats: Float[];
};

const slides: Slide[] = [
  {
    id: "spring-sale",
    eyebrow: "پیشنهاد ویژه",
    title: "جشنواره فروش بهاره",
    subtitle: "تا ۷۰٪ تخفیف روی هزاران کالای منتخب",
    cta: { label: "مشاهده پیشنهادها", href: "/products" },
    bg: "from-[#fcb800] via-[#f5a623] to-[#e8890c]",
    accent: "bg-white/15",
    floats: [
      // rings
      { cls: "left-[7%] top-[16%] w-10 h-10 border-4 border-white/30 rounded-full" },
      { cls: "left-[24%] bottom-[18%] w-6 h-6 border-[3px] border-white/25 rounded-full" },
      { cls: "right-[9%] top-[20%] w-12 h-12 border-4 border-white/25 rounded-full" },
      { cls: "right-[25%] bottom-[16%] w-7 h-7 border-[3px] border-white/20 rounded-full" },
      // dots
      { cls: "left-[16%] top-[50%] w-3 h-3 bg-white/40 rounded-full" },
      { cls: "left-[30%] top-[22%] w-2 h-2 bg-white/35 rounded-full" },
      { cls: "right-[18%] top-[55%] w-3 h-3 bg-white/40 rounded-full" },
      { cls: "right-[31%] top-[26%] w-2 h-2 bg-white/30 rounded-full" },
      // squares (diamonds)
      { cls: "left-[11%] bottom-[28%] w-4 h-4 bg-white/25 rotate-45 rounded-[3px]" },
      { cls: "right-[13%] top-[38%] w-4 h-4 bg-white/20 rotate-12 rounded-[3px]" },
      // thin bars
      { cls: "left-[40%] top-[12%] w-10 h-1 bg-white/30 rotate-6 rounded-full" },
      { cls: "right-[38%] bottom-[22%] w-12 h-1 bg-white/25 -rotate-12 rounded-full" },
    ],
  },
  {
    id: "new-in",
    eyebrow: "تازه‌ها",
    title: "جدیدترین محصولات رسید",
    subtitle: "هر هفته با جدیدترین کالاها به‌روز می‌شویم",
    cta: { label: "دیدن جدیدها", href: "/products" },
    bg: "from-[#1c1c1c] via-[#2a2a2a] to-[#3a3220]",
    accent: "bg-[#fcb800]/15",
    floats: [
      // rings — yellow-tinted on the dark slide
      { cls: "left-[8%] top-[18%] w-12 h-12 border-4 border-[#fcb800]/40 rounded-full" },
      { cls: "left-[25%] bottom-[16%] w-6 h-6 border-[3px] border-[#fcb800]/35 rounded-full" },
      { cls: "right-[10%] top-[22%] w-10 h-10 border-4 border-white/25 rounded-full" },
      { cls: "right-[26%] bottom-[18%] w-7 h-7 border-[3px] border-[#fcb800]/30 rounded-full" },
      // dots
      { cls: "left-[17%] top-[52%] w-3 h-3 bg-[#fcb800]/60 rounded-full" },
      { cls: "left-[31%] top-[24%] w-2 h-2 bg-white/40 rounded-full" },
      { cls: "right-[19%] top-[56%] w-3 h-3 bg-white/40 rounded-full" },
      { cls: "right-[32%] top-[28%] w-2 h-2 bg-[#fcb800]/50 rounded-full" },
      // squares (diamonds)
      { cls: "left-[12%] bottom-[30%] w-4 h-4 bg-[#fcb800]/40 rotate-45 rounded-[3px]" },
      { cls: "right-[14%] top-[40%] w-4 h-4 bg-white/25 -rotate-12 rounded-[3px]" },
      // thin bars
      { cls: "left-[41%] top-[14%] w-10 h-1 bg-[#fcb800]/40 -rotate-6 rounded-full" },
      { cls: "right-[39%] bottom-[24%] w-12 h-1 bg-white/25 rotate-12 rounded-full" },
    ],
  },
  {
    id: "free-shipping",
    eyebrow: "خرید آسان",
    title: "ارسال رایگان برای خرید بالای ۹۰ هزار تومان",
    subtitle: "تحویل سریع، پرداخت امن، بازگشت آسان ۹۰ روزه",
    cta: { label: "شروع خرید", href: "/products" },
    bg: "from-[#0f4c3a] via-[#166249] to-[#1d7a5c]",
    accent: "bg-white/10",
    floats: [
      // rings
      { cls: "left-[7%] top-[15%] w-10 h-10 border-4 border-white/30 rounded-full" },
      { cls: "left-[23%] bottom-[17%] w-7 h-7 border-[3px] border-white/25 rounded-full" },
      { cls: "right-[8%] top-[19%] w-12 h-12 border-4 border-white/25 rounded-full" },
      { cls: "right-[24%] bottom-[15%] w-6 h-6 border-[3px] border-white/20 rounded-full" },
      // dots
      { cls: "left-[15%] top-[51%] w-3 h-3 bg-white/40 rounded-full" },
      { cls: "left-[29%] top-[23%] w-2 h-2 bg-white/35 rounded-full" },
      { cls: "right-[17%] top-[54%] w-3 h-3 bg-white/40 rounded-full" },
      { cls: "right-[30%] top-[27%] w-2 h-2 bg-white/30 rounded-full" },
      // squares (diamonds)
      { cls: "left-[10%] bottom-[29%] w-4 h-4 bg-white/25 -rotate-12 rounded-[3px]" },
      { cls: "right-[12%] top-[39%] w-4 h-4 bg-white/20 rotate-45 rounded-[3px]" },
      // thin bars
      { cls: "left-[39%] top-[13%] w-10 h-1 bg-white/30 rotate-6 rounded-full" },
      { cls: "right-[37%] bottom-[23%] w-12 h-1 bg-white/25 -rotate-12 rounded-full" },
    ],
  },
];

export default function HeadSlider() {
  return (
    <div className="w-full mt-20 px-4 sm:px-0" dir="rtl">
      <Swiper
        modules={[Pagination, Autoplay]}
        direction="horizontal"
        loop
        autoplay={{ delay: 5000, disableOnInteraction: false }}
        pagination={{ clickable: true }}
        className="h-[280px] sm:h-[340px] w-full rounded-xl overflow-hidden"
      >
        {slides.map((slide) => (
          <SwiperSlide key={slide.id}>
            <div
              className={`relative h-full w-full bg-gradient-to-l ${slide.bg} text-white flex items-center overflow-hidden`}
            >
              {/* large soft circles for depth */}
              <div
                className={`absolute -top-16 -left-16 w-64 h-64 rounded-full ${slide.accent}`}
              />
              <div
                className={`absolute -bottom-24 -right-10 w-80 h-80 rounded-full ${slide.accent}`}
              />
              {/* scattered CSS shapes — decorative only */}
              <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
                {slide.floats.map((f, i) => (
                  <div key={i} className={`absolute ${f.cls}`} />
                ))}
              </div>
              <div className="relative z-10 w-full px-6 sm:px-14 flex flex-col gap-3 sm:gap-4">
                <span className="w-fit text-xs sm:text-sm font-bold bg-white/20 rounded-full px-4 py-1">
                  {slide.eyebrow}
                </span>
                <h2 className="text-2xl sm:text-4xl font-bold leading-snug max-w-2xl">
                  {slide.title}
                </h2>
                <p className="text-sm sm:text-lg text-white/85 max-w-xl">
                  {slide.subtitle}
                </p>
                <Link
                  href={slide.cta.href}
                  className="w-fit mt-1 bg-white text-[#111] text-sm sm:text-base font-bold rounded-md px-6 py-2.5 hover:bg-[#f0f0f0] transition-colors"
                >
                  {slide.cta.label}
                </Link>
              </div>
            </div>
          </SwiperSlide>
        ))}
      </Swiper>
    </div>
  );
}