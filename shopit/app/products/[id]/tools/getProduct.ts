import axios from "axios";

// One product as the API returns it. Mirrors the backend Product schema —
// the old inline interface typed fields as literal types (`title: ""`) and
// empty tuples, which compiled but described nothing.
export interface ProductData {
  _id: string;
  id: string;
  title: string;
  available: number;
  price: number;
  description: string;
  pictureUrls: string[];
  categories: string[];
  tags: string[];
  info: { infoTitle: string; info: string }[];
  options: string[];
  comments: { comment: string; commentedBy: string; date: string }[];
  discountPercent?: number;
  discountEndsAt?: string | null;
}

// output: ProductData | "not-found" | "error"
// 404 means the product is gone or hidden — the page renders its 404
// treatment. Any other failure is a network/server error, which is
// retryable and gets a different message. The old version let axios throw
// into the caller's effect, leaving the page an empty shell forever.
export default async function getProduct(
  productId: string
): Promise<ProductData | "not-found" | "error"> {
  try {
    const res = await axios.post(
      `${process.env.NEXT_PUBLIC_BASE_URL}/api/product`,
      { productId }
    );
    return res.data as ProductData;
  } catch (error: unknown) {
    const status = (error as { response?: { status?: number } })?.response
      ?.status;
    if (status === 404) return "not-found";
    return "error";
  }
}