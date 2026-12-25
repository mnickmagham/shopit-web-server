"use client";
import Image from "next/image";
import WishlistSvg from "@/svg/wishlist.svg";
import { addToWishlist as addHandler } from "../tools/addToWishlist";
import { useDispatch, useSelector } from "react-redux";
import { addToWishlist } from "@/store/wishlist";
import { setNotice } from "@/store/ui";

// Wishlist chip. Adding requires a session: signed-out clicks say so
// instead of building a local list that the DB would never see (per
// product decision — no more local-only adds). Identity comes from Redux
// state.user.token, never a cookie read at render (that was undefined
// during SSR, so signed-in adds silently never reached the API).
//
// Feedback goes through ui.notice — the global toast with a built-in
// 3-second expiry — instead of the persistent ui.error slot.
export default function AddToWishlistBtn({
  productId,
}: {
  productId: string;
}) {
  const dispatch = useDispatch();
  const token = useSelector((state: { user: { token: string | null } }) => state.user.token);
  const wishlist = useSelector((state: { wishlist: { wishlist: string[] } }) =>
    state.wishlist.wishlist
  );

  const inWishlist = wishlist.includes(productId);

  const handleAddToWishlist = async () => {
    if (inWishlist) return; // already there — no duplicate, no message spam

    if (!token) {
      dispatch(setNotice("برای افزودن به علاقه‌مندی وارد حساب خود شوید"));
      return;
    }

    const res = await addHandler(productId, token);
    if (res && typeof res === "object" && "wishlist" in res) {
      dispatch(addToWishlist(productId));
      dispatch(setNotice("به لیست علاقه‌مندی اضافه شد"));
    } else {
      dispatch(setNotice("دوباره تلاش کنید"));
    }
  };

  return (
    <button
      type="button"
      onClick={handleAddToWishlist}
      aria-pressed={inWishlist}
      className="flex flex-col items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fcb800]/60 rounded-md p-1"
    >
      <Image
        src={WishlistSvg}
        alt=""
        width={20}
        height={20}
        className={inWishlist ? "opacity-40" : ""}
      />
      <div className="text-xs font-semibold text-[#555]">
        {inWishlist ? "افزوده شد" : "علاقه‌مندی"}
      </div>
    </button>
  );
}