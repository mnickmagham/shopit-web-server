import axios from "axios";

// Adds a product to the signed-in user's wishlist on the server.
// The old file imported useDispatch (a hook, in a non-component module —
// a lint bomb) and returned the raw error object on failure; it now
// returns the API payload or a plain error string, like addToCart.ts.
// Sole importer: components/AddToWishlistBtn.tsx.
// input: productId, token (the session jwt, from Redux)
// output: { wishlist: ... } | { error: string }
export const addToWishlist = async (
  productId: string,
  token: string
): Promise<{ wishlist: unknown } | { error: string }> => {
  try {
    const res = await axios.post(
      `${process.env.NEXT_PUBLIC_BASE_URL}/api/wishlist/add`,
      { jwt: token, productId }
    );
    if (res.status === 200) return res.data;
    return { error: "خطا در برقراری ارتباط" };
  } catch (error: unknown) {
    const message = (error as { response?: { data?: { message?: string } } })
      ?.response?.data?.message;
    return { error: message || "خطا در برقراری ارتباط" };
  }
};