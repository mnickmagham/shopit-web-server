import axios from "axios";
import Cookies from "js-cookie";

// The post-login/local merge, shared by SignInForm (fresh login) and the
// profile page (session restore). The user has ALREADY been marked logged in
// when this runs, so the session cookie is the token source — same convention
// as handleUpdateCart.
//
// Cart: the server dedupes and sums (newCart in cartUpdate.ts), so sending
// the concatenated guest+account array is safe.
// Wishlist: /api/wishlist/add is per-item idempotent (unique index), so
// adding guest ids the account already has is a no-op.
//
// output: { cart: CartItem[] } on success | { error: string } — a failed
// merge never throws; the caller decides what to show.

export interface MergeCartItem {
  productId: string;
  quantity: number;
}

export const resolveLocalMerge = async (
  localCart: MergeCartItem[],
  localWishlist: string[],
  accountCart: MergeCartItem[]
): Promise<{ cart: MergeCartItem[] } | { error: string }> => {
  const token = Cookies.get("session");
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;
  try {
    // A cart merge is only a write when the guest cart has something to give.
    let cart: MergeCartItem[] = accountCart;
    if (localCart.length > 0) {
      const res = await axios.post(`${baseUrl}/api/cart/new`, {
        jwt: token,
        cart: [...localCart, ...accountCart],
      });
      cart = res.data.cart;
    }
    for (const productId of localWishlist) {
      try {
        await axios.post(`${baseUrl}/api/wishlist/add`, {
          jwt: token,
          productId,
        });
      } catch {
        // One bad id must not sink the rest of the wishlist merge.
      }
    }
    return { cart };
  } catch {
    return { error: "خطا در برقراری ارتباط" };
  }
};