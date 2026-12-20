"use client";

import { useCallback, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { removeFromWishlist } from "@/store/wishlist";
import {
  WishlistProduct,
  handleGetProductsByIds,
  handleGetWishlist,
  handleRemoveFromWishlist,
} from "../tools/handleWishlistRequests";
import Product from "./product";

// The wishlist list. Identity comes from Redux (state.user.token) — the old
// version read the session cookie directly and fell back to the local slice,
// two sources of truth on one page. Signed-out visitors see their local
// wishlist (read-only: there is no server copy to edit).
//
// The old version did setProducts(await handleGetWishList(...)) where the
// tool could return an error object — an AxiosError landing in the products
// array as if it were a product. The { products } | { error } contract kills
// that class of bug.

export default function ProductsList() {
  const dispatch = useDispatch();
  const token = useSelector((state: { user: { token: string | null } }) => state.user.token);
  const localWishlist: string[] = useSelector(
    (state: { wishlist: { wishlist: string[] } }) => state.wishlist.wishlist
  );

  const [products, setProducts] = useState<WishlistProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");

  const fetchWishlist = useCallback(async () => {
    setLoading(true);
    if (token) {
      const res = await handleGetWishlist(token);
      if ("error" in res) {
        setError(res.error);
      } else {
        setError("");
        setProducts(res.products);
      }
      setLoading(false);
      return;
    }
    // Signed-out: the wishlist is a list of product ids in local Redux.
    if (localWishlist.length === 0) {
      setProducts([]);
      setLoading(false);
      return;
    }
    const res = await handleGetProductsByIds(localWishlist);
    if ("error" in res) {
      setError(res.error);
    } else {
      setError("");
      setProducts(res.products);
    }
    setLoading(false);
    // localWishlist only matters in the signed-out branch; re-fetching on
    // every local mutation while signed in would fight the server copy.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  useEffect(() => {
    void fetchWishlist();
  }, [fetchWishlist]);

  const handleRemove = async (productId: string) => {
    setActionError("");
    // Local slice first, always — it is what the navbar badge and the
    // login-merge read.
    dispatch(removeFromWishlist(productId));
    if (!token) {
      setProducts((prev) => prev.filter((p) => p._id !== productId));
      return;
    }
    setRemovingId(productId);
    const res = await handleRemoveFromWishlist(token, productId);
    setRemovingId(null);
    if ("error" in res) {
      setActionError(res.error);
      return;
    }
    setProducts((prev) => prev.filter((p) => p._id !== productId));
  };

  if (loading) {
    // Skeleton rows shaped like the real list — same idiom as the cart.
    return (
      <div
        className="bg-white border border-[#d1d1d1] rounded-md overflow-hidden divide-y divide-[#f0f0f0]"
        aria-busy
      >
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex items-center gap-4 px-5 py-4 animate-pulse">
            <div className="w-[72px] h-[72px] rounded-md bg-[#f0f0f0] shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-[#f0f0f0] rounded w-2/3" />
              <div className="h-3 bg-[#f0f0f0] rounded w-1/4" />
            </div>
            <div className="w-24 h-6 bg-[#f0f0f0] rounded-full" />
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center gap-4">
        <div className="text-center text-2xl font-bold">{error}</div>
        <button
          type="button"
          onClick={() => void fetchWishlist()}
          className="h-10 px-6 rounded-md font-bold bg-[#fcb800] text-black hover:bg-[#e5a700] transition-colors"
        >
          تلاش دوباره
        </button>
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 py-16 text-center">
        <div
          className="w-16 h-16 rounded-full bg-[#faeef1] flex items-center justify-center text-3xl"
          aria-hidden
        >
          🤍
        </div>
        <div className="text-xl font-bold text-[#222]">
          لیست علاقه مندی ها خالی است
        </div>
        <div className="text-sm text-[#999]">
          محصولی را که دوستش دارید با دکمه ♡ علامت بزنید تا اینجا بماند.
        </div>
        <a
          href="/"
          className="h-11 px-8 rounded-md font-bold bg-[#fcb800] text-black hover:bg-[#e5a700] transition-colors flex items-center"
        >
          بازگشت به فروشگاه
        </a>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {actionError && (
        <div className="text-sm font-semibold text-red-600" role="alert">
          {actionError}
        </div>
      )}
      <section className="bg-white border border-[#d1d1d1] rounded-md overflow-hidden divide-y divide-[#f0f0f0]">
        {products.map((item) => (
          <Product
            key={item._id}
            item={item}
            removing={removingId === item._id}
            onRemove={handleRemove}
          />
        ))}
      </section>
    </div>
  );
}