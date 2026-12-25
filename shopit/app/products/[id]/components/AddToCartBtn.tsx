"use client";
import { setNotice } from "@/store/ui";
import { setCart } from "@/store/user";
import { addToCart } from "../tools/addToCart";
import { useDispatch, useSelector } from "react-redux";

// Signed-out visitors mutate the local Redux cart; signed-in users go
// through /api/cart with the session jwt from Redux (the cookie read in the
// old page passed undefined, so signed-in adds silently fell into the
// local branch). The handler lives on the BUTTON now — the old div-wrapped
// button was unreachable by keyboard.
//
// Feedback goes through ui.notice (transient, auto-expiring via the global
// NoticeToast): the old version said nothing on success and dumped errors
// into the persistent ui.error slot that never cleared.
export default function AddToCartBtn({
  productId,
  quantity,
}: {
  productId: string;
  quantity: number;
}) {
  const dispatch = useDispatch();

  const token = useSelector((state: { user: { token: string | null } }) => state.user.token);
  const cart = useSelector((state: { user: { cart: { productId: string; quantity: number }[] } }) =>
    state.user.cart
  );

  const handleCart = async () => {
    if (!productId) return;
    if (!token) {
      const existing = cart.find((item) => item.productId === productId);
      dispatch(
        setCart(
          existing
            ? cart.map((item) =>
                item.productId === productId
                  ? { ...item, quantity: item.quantity + quantity }
                  : item
              )
            : [...cart, { productId, quantity }]
        )
      );
      dispatch(setNotice("به سبد خرید اضافه شد"));
      return;
    }
    const res = await addToCart(token, productId, quantity);
    if ("error" in res) {
      dispatch(
        setNotice(
          typeof res.error === "string" ? res.error : "خطا در برقراری ارتباط"
        )
      );
      return;
    }
    dispatch(setNotice("به سبد خرید اضافه شد"));
    dispatch(setCart(res.cart));
  };

  return (
    <button
      type="button"
      onClick={handleCart}
      className="w-full xl:w-fit items-center justify-center text-center sm:px-8 sm:py-3 px-4 py-2 text-sm sm:text-base font-bold bg-[#fcb800] hover:bg-[#f0ad00] active:bg-[#e0a000] transition-colors text-black rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111]/40"
    >
      افزودن به سبد خرید
    </button>
  );
}