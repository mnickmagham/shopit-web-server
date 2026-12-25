"use client";
import MinusSvg from "@/svg/minus.svg";
import PlusSvg from "@/svg/plus.svg";
import Image from "next/image";

// Quantity stepper. The old version stored parseInt(raw) — typing "abc"
// put NaN in state and straight into the cart. Now typed input is
// digits-only and the committed quantity is always a sanitized integer,
// clamped to [1, max] where max is the available stock.
export default function QuantityInput({
  quantity,
  setQuantity,
  max,
}: {
  quantity: number;
  setQuantity: (q: number) => void;
  // Available stock; undefined means unbounded.
  max?: number;
}) {
  const clamp = (value: number): number => {
    if (!Number.isFinite(value) || value < 1) return 1;
    if (typeof max === "number" && max > 0 && value > max) return max;
    return Math.floor(value);
  };

  const onChange = (raw: string) => {
    // Keep only digits while typing; commit the sanitized number.
    const digits = raw.replace(/\D/g, "");
    setQuantity(clamp(parseInt(digits || "1", 10)));
  };

  return (
    <div
      className="flex items-center border border-[#eee] rounded-md w-full xl:w-fit justify-between bg-white"
      dir="ltr"
    >
      <button
        type="button"
        aria-label="کاهش تعداد"
        className="cursor-pointer p-3 hover:bg-[#f6f6f6] rounded-r-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fcb800]/60 disabled:opacity-40"
        onClick={() => setQuantity(clamp(quantity - 1))}
        disabled={quantity <= 1}
      >
        <Image src={MinusSvg} alt="" width={15} height={15} />
      </button>
      <input
        type="text"
        inputMode="numeric"
        aria-label="تعداد"
        className="w-12 text-center text-lg font-semibold bg-transparent border-none outline-none"
        value={quantity}
        onChange={(e) => onChange(e.target.value)}
      />
      <button
        type="button"
        aria-label="افزایش تعداد"
        className="cursor-pointer p-3 hover:bg-[#f6f6f6] rounded-l-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fcb800]/60 disabled:opacity-40"
        onClick={() => setQuantity(clamp(quantity + 1))}
        disabled={typeof max === "number" && max > 0 && quantity >= max}
      >
        <Image src={PlusSvg} alt="" width={15} height={15} />
      </button>
    </div>
  );
}