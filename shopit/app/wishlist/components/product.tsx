"use client";

import { useRouter } from "next/navigation";
import Image from "next/image";
import deleteIcon from "@/svg/delete.svg";
import { WishlistProduct } from "../tools/handleWishlistRequests";

// input: item, removing, onRemove
// One wishlist row inside the shared card: picture, title, price, an
// availability pill, and a delete button that actually deletes (the old
// onClick was commented out — a dead button on a page you couldn't edit).
export default function Product({
  item,
  removing,
  onRemove,
}: {
  item: WishlistProduct;
  removing: boolean;
  onRemove: (productId: string) => void;
}) {
  const router = useRouter();
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-4 px-4 sm:px-5 py-4">
      {/* Identity: picture + title */}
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
        <button
          type="button"
          onClick={() => router.push(`/products/${item._id}`)}
          className="text-start font-semibold text-[#222] hover:text-[#b8860b] transition-colors leading-6"
        >
          {item.title}
        </button>
      </div>

      {/* Price, availability pill, delete */}
      <div className="flex items-center justify-between sm:justify-end gap-4 sm:gap-6">
        <span dir="ltr" className="font-bold text-[#222] text-sm">
          {new Intl.NumberFormat("fa-IR").format(item.price)} تومان
        </span>
        <span
          className={`text-[11px] font-semibold px-2.5 py-1 rounded-full shrink-0 ${
            item.available
              ? "bg-[#e3f2e8] text-[#1e7a45]"
              : "bg-[#e8e8ed] text-[#4a4a55]"
          }`}
        >
          {item.available ? "موجود" : "ناموجود"}
        </span>
        <button
          type="button"
          aria-label="حذف از علاقه مندی ها"
          disabled={removing}
          className="shrink-0 p-2 rounded-md transition-colors hover:bg-[#fdf1f1] disabled:opacity-40 [&>svg]:opacity-50 hover:[&>svg]:opacity-100"
          onClick={() => onRemove(item._id)}
        >
          <Image src={deleteIcon} alt="حذف" width={20} height={20} />
        </button>
      </div>
    </div>
  );
}