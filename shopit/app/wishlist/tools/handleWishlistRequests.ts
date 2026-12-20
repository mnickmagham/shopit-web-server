import axios from "axios";

// The wishlist page's API layer — same contract as the cart and tickets
// tools: token in the request body (the repo convention), { error } on
// failure, typed payload on success.
// output types mirror shopit-backend/src/controllers/wishlistController.ts.

// Only the fields the wishlist renders; mirrors models/Product.ts.
export interface WishlistProduct {
  _id: string;
  title: string;
  price: number;
  available: number;
  pictureUrls: string[];
}

// input: token
// output: { products: WishlistProduct[] } | { error: string }
// The backend answers 200 with [] for an account without a wishlist document
// (the normal new-account state), so an empty list is never an error here.
export const handleGetWishlist = async (token: string) => {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;
  try {
    const res = await axios.post(`${baseUrl}/api/wishlist/get`, {
      jwt: token,
    });
    if (res.status === 200) {
      return { products: res.data as WishlistProduct[] };
    }
    return { error: "Something went wrong" };
  } catch (error: any) {
    return {
      error: error.response?.data?.message || "خطا در برقراری ارتباط",
    };
  }
};

// input: token, productId
// output: { ok: true } | { error: string }
// Removing from a wishlist that doesn't exist is an idempotent 200 on the
// server — only a real failure surfaces an error.
export const handleRemoveFromWishlist = async (
  token: string,
  productId: string
) => {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;
  try {
    const res = await axios.post(`${baseUrl}/api/wishlist/remove`, {
      jwt: token,
      productId,
    });
    if (res.status === 200) {
      return { ok: true as const };
    }
    return { error: "Something went wrong" };
  } catch (error: any) {
    return {
      error: error.response?.data?.message || "خطا در برقراری ارتباط",
    };
  }
};

// input: product ids (public endpoint, no auth)
// output: { products: WishlistProduct[] } | { error: string }
// Used for signed-out visitors whose wishlist lives only in local Redux.
export const handleGetProductsByIds = async (ids: string[]) => {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;
  try {
    const res = await axios.post(`${baseUrl}/api/products/ids`, { ids });
    if (res.status === 200) {
      return { products: res.data as WishlistProduct[] };
    }
    return { error: "Something went wrong" };
  } catch (error: any) {
    return {
      error: error.response?.data?.message || "خطا در برقراری ارتباط",
    };
  }
};