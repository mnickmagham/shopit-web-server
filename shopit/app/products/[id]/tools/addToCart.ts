import axios from "axios";

// input: token (the session jwt), productId, quantity
// output: { success: string, cart } | { error: string }
//
// The old signature took userId and posted { userId, productId, quantity }
// with no token at all — /api/cart sits behind requireAuth, which reads the
// token from the request body, so every signed-in add-to-cart died with 401
// inside the catch and the user saw nothing happen. Identity travels as the
// verified jwt now, like every other authenticated call in this repo.
export const addToCart = async (
  token: string,
  productId: string,
  quantity: number
) => {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;
  try {
    const res = await axios.post(`${baseUrl}/api/cart`, {
      jwt: token,
      productId,
      quantity,
    });
    if (res.status === 200) {
      return { success: "Product added to cart", cart: res.data.cart };
    }
    return { error: "Failed to add to cart", message: res.data?.message };
  } catch (error: any) {
    return {
      error: error.response?.data?.message || "خطا در برقراری ارتباط",
    };
  }
};