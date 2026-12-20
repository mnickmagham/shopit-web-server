import { setError } from "@/store/ui";
import { setCart } from "@/store/user";
import { addToCart } from "../tools/addToCart";
import { useDispatch, useSelector } from "react-redux";

// Signed-out visitors mutate the local Redux cart; signed-in users go
// through /api/cart with the session jwt in the body. The old version keyed
// on state.user._id and passed it as the identity — but the endpoint verifies
// the jwt, so signed-in adds 401'd silently. Identity is the token now.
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
      return;
    }
    const res = await addToCart(token, productId, quantity);
    if ("error" in res) {
      dispatch(setError(typeof res.error === "string" ? res.error : "خطا در برقراری ارتباط"));
      return;
    }
    dispatch(setError(""));
    dispatch(setCart(res.cart));
  };

  return (
    <div
      onClick={handleCart}
      className="w-full xl:w-fit items-center justify-center text-center sm:p-6 p-2 text-lg font-semibold bg-[#fcb800] hover:bg-[#fcb155] transition-all duration-300 text-black rounded-md "
    >
      {" "}
      <button type="button">افزودن به سبد خرید</button>
    </div>
  );
}