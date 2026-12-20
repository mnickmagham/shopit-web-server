import axios from "axios";

// The cart page's API layer. One shape for every call, matching the tickets
// tools: token in the request body (the repo convention), { error } on
// failure, typed payload on success.
// output types mirror shopit-backend/src/controllers/cartUpdate.ts.

export interface CartItem {
  productId: string;
  quantity: number;
}

// Mirrors shopit-backend/src/models/Product.ts (only the fields the cart
// renders). The old Item interfaces typed literal values (title: "",
// price: number) — fiction that compiled but described nothing.
export interface CartProduct {
  _id: string;
  title: string;
  price: number;
  available: number;
  pictureUrls: string[];
}

// The server's ceiling (MAX_QUANTITY in cartUpdate.ts). The UI mirrors it so
// the stepper cannot offer what the API would reject.
export const MAX_QUANTITY = 99;

// input: token, productId, quantity (0 removes the line)
// output: { cart: CartItem[] } | { error: string }
export const handleUpdateCartQuantity = async (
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
      return { cart: res.data.cart as CartItem[] };
    }
    return { error: "Something went wrong" };
  } catch (error: any) {
    return {
      error: error.response?.data?.message || "خطا در برقراری ارتباط",
    };
  }
};

// input: product ids
// output: { products: CartProduct[] } | { error: string }
export const handleGetProductsByIds = async (ids: string[]) => {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;
  try {
    const res = await axios.post(`${baseUrl}/api/products/ids`, { ids });
    if (res.status === 200) {
      return { products: res.data as CartProduct[] };
    }
    return { error: "Something went wrong" };
  } catch (error: any) {
    return {
      error: error.response?.data?.message || "خطا در برقراری ارتباط",
    };
  }
};

// Persian digit formatting for prices, consistent with the storefront
// (prices render as plain numbers + "تومان" elsewhere; here grouped).
export const formatPrice = (value: number) =>
  new Intl.NumberFormat("fa-IR").format(value);