"use client";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import Route from "@/components/Route";
import { useDispatch, useSelector } from "react-redux";
import { useCallback, useEffect, useState } from "react";
import { setCart } from "@/store/user";
import {
  CartItem,
  CartProduct,
  handleGetProductsByIds,
  handleUpdateCartQuantity,
} from "./tools/handleCartRequests";
import ProductList from "./components/ProductList";
import Payment from "./components/Payment";
import RefreshBtn from "./components/RefreshBtn";
import BackToHomeBtn from "./components/BackToHomeBtn";
import Loading from "./components/Loading";
import Empty from "./components/Empty";

// The cart, rebuilt on the tickets-page template: identity from Redux only
// (state.user.token), every mutation through one typed tool with an { error }
// contract, real loading/error states (a failed fetch is no longer an empty
// cart), and a working quantity stepper. Signed-out visitors keep the local
// Redux cart and edit it locally — there is no server copy to edit.
//
// The old page posted { userId, productId } to /api/cart with no jwt; the
// route sits behind requireAuth, so every signed-in mutation died with 401
// and the catch swallowed it. That class of bug is gone: one tool, token in
// the body, errors surfaced.

interface CartLine {
  product: CartProduct;
  quantity: number;
}

export default function Cart() {
  const dispatch = useDispatch();
  const cart: CartItem[] = useSelector(
    (state: { user: { cart: CartItem[] } }) => state.user.cart
  );
  const token = useSelector((state: { user: { token: string | null } }) => state.user.token);

  const [items, setItems] = useState<CartLine[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");

  // Fetch product details for the current cart. Runs on mount and whenever
  // the cart changes (add/remove elsewhere, or our own mutation syncing
  // Redux); quantities always come from the cart, prices from the product.
  const fetchProducts = useCallback(
    async (currentCart: CartItem[]) => {
      if (currentCart.length === 0) {
        setItems([]);
        setLoading(false);
        setError("");
        return;
      }
      const res = await handleGetProductsByIds(
        currentCart.map((item) => item.productId)
      );
      if ("error" in res) {
        setError(res.error);
      } else {
        setError("");
        // Join in cart order; products the API doesn't know about (deleted)
        // are dropped instead of rendering as NaN rows.
        const byId = new Map(res.products.map((p) => [p._id, p]));
        setItems(
          currentCart
            .filter((item) => byId.has(item.productId))
            .map((item) => ({
              product: byId.get(item.productId)!,
              quantity: item.quantity,
            }))
        );
      }
      setLoading(false);
    },
    []
  );

  useEffect(() => {
    void fetchProducts(cart);
    // Deliberately keyed on cart only: fetchProducts is stable and the cart
    // array identity is the only input that changes the result.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart]);

  // One mutation path for signed-in users: call the API, replace the Redux
  // cart with the server's answer, let the fetch effect above re-render.
  // Signed-out: edit the local cart directly.
  const updateQuantity = async (productId: string, quantity: number) => {
    setActionError("");
    if (!token) {
      if (quantity <= 0) {
        dispatch(setCart(cart.filter((item) => item.productId !== productId)));
      } else {
        dispatch(
          setCart(
            cart.map((item) =>
              item.productId === productId ? { ...item, quantity } : item
            )
          )
        );
      }
      return;
    }
    setUpdatingId(productId);
    const res = await handleUpdateCartQuantity(token, productId, quantity);
    setUpdatingId(null);
    if ("error" in res) {
      setActionError(res.error);
      return;
    }
    dispatch(setCart(res.cart));
  };

  const handleDelete = (productId: string) => updateQuantity(productId, 0);

  const refresh = () => {
    setLoading(true);
    void fetchProducts(cart);
  };

  return (
    <div className="bg-[#fff]">
      <Navbar />
      <Route />
      <div
        className="flex flex-col sm:p-10 p-4 text-black w-full xl:w-4/5 mx-auto sm:mb-20 sm:mt-14 mt-4 gap-6"
        dir="rtl"
      >
        <div className="md:text-5xl text-3xl font-bold">سبد خرید</div>
        {loading ? (
          <Loading />
        ) : error ? (
          <section className="bg-white border border-[#d1d1d1] rounded-md p-10 text-center mb-10">
            <p className="text-sm text-[#777] mb-4">{error}</p>
            <button
              type="button"
              onClick={refresh}
              className="h-10 px-6 rounded-md font-bold bg-[#fcb800] text-black hover:bg-[#e5a700] transition-colors"
            >
              تلاش دوباره
            </button>
          </section>
        ) : items.length === 0 ? (
          <Empty />
        ) : (
          <>
            {/* Rows on the right, sticky summary rail on the left (desktop). */}
            <div className="flex flex-col lg:flex-row gap-6 items-start">
              <div className="flex-1 w-full flex flex-col gap-4">
                {actionError && (
                  <div
                    className="text-sm font-semibold text-[#b42323]"
                    role="alert"
                  >
                    {actionError}
                  </div>
                )}
                <ProductList
                  items={items}
                  updatingId={updatingId}
                  onQuantityChange={updateQuantity}
                  onDelete={handleDelete}
                />
                <div className="flex flex-col sm:flex-row justify-between gap-4 sm:px-1">
                  <BackToHomeBtn />
                  <RefreshBtn onRefresh={refresh} />
                </div>
              </div>
              <Payment items={items} />
            </div>
          </>
        )}
      </div>
      <Footer />
    </div>
  );
}