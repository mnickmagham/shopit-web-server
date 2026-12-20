"use client";

import { useRouter } from "next/navigation";
import Image from "next/image";
import deleteIcon from "@/svg/delete.svg";
import {
  CartProduct,
  MAX_QUANTITY,
  formatPrice,
} from "../tools/handleCartRequests";

// input: item, quantity, updating, onQuantityChange, onDelete
// One cart row: picture, title, unit price, a quantity pill-stepper, the
// line total, and delete. All mutation state (updating) is owned by the
// page — this component renders and calls.
export default function Product({
  item,
  quantity,
  updating,
  onQuantityChange,
  onDelete,
}: {
  item: CartProduct;
  quantity: number;
  updating: boolean;
  onQuantityChange: (productId: string, quantity: number) => void;
  onDelete: (productId: string) => void;
}) {
  const router = useRouter();
  const total = item.price * quantity;

  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-4 px-4 sm:px-5 py-4">
      {/* Identity: picture + title + unit price */}
      <div className="flex items-center gap-4 flex-1 min-w-0">
        <button
          type="button"
          onClick={() => router.push(`/products/${item._id}`)}
          className="shrink-0 rounded-md overflow-hidden border border-[#eee] bg-[#fafafa]"
          aria-label={item.title}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={item.pictureUrls[0] || ""}
            alt={item.title}
            width={72}
            height={72}
            className="w-[72px] h-[72px] object-cover"
          />
        </button>
        <div className="min-w-0">
          <button
            type="button"
            onClick={() => router.push(`/products/${item._id}`)}
            className="block text-start font-semibold text-[#222] hover:text-[#b8860b] transition-colors leading-6"
          >
            {item.title}
          </button>
          <span className="text-xs text-[#999]" dir="ltr">
            {formatPrice(item.price)} تومان
          </span>
        </div>
      </div>

      {/* Controls: stepper, line total, delete */}
      <div className="flex items-center justify-between sm:justify-end gap-4 sm:gap-6">
        <div className="flex items-center border border-[#d9d9d9] rounded-md overflow-hidden bg-white">
          <button
            type="button"
            aria-label="کاهش تعداد"
            disabled={updating || quantity <= 1}
            className="w-9 h-9 flex items-center justify-center text-lg text-[#555] transition-colors hover:bg-[#f7f7f8] disabled:opacity-40 disabled:hover:bg-transparent"
            onClick={() => onQuantityChange(item._id, quantity - 1)}
          >
            −
          </button>
          <span
            dir="ltr"
            className="w-10 h-9 flex items-center justify-center text-sm font-bold text-[#222] border-x border-[#d9d9d9] bg-[#fafafa]"
          >
            {quantity}
          </span>
          <button
            type="button"
            aria-label="افزایش تعداد"
            disabled={updating || quantity >= MAX_QUANTITY}
            className="w-9 h-9 flex items-center justify-center text-lg text-[#555] transition-colors hover:bg-[#f7f7f8] disabled:opacity-40 disabled:hover:bg-transparent"
            onClick={() => onQuantityChange(item._id, quantity + 1)}
          >
            +
          </button>
        </div>

        <div className="text-start sm:w-32">
          <div className="text-[11px] text-[#999] hidden sm:block">
            جمع ردیف
          </div>
          <span dir="ltr" className="font-bold text-[#222] text-sm">
            {formatPrice(total)} تومان
          </span>
        </div>

        <button
          type="button"
          aria-label="حذف از سبد خرید"
          disabled={updating}
          className="shrink-0 p-2 rounded-md transition-colors hover:bg-[#fdf1f1] disabled:opacity-40 [&>svg]:opacity-50 hover:[&>svg]:opacity-100"
          onClick={() => onDelete(item._id)}
        >
          <Image src={deleteIcon} alt="حذف" width={20} height={20} />
        </button>
      </div>
    </div>
  );
}