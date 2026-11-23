import axios from "axios";

export const mergeWishlistToDb = async (
  token: string,
  localWishlist: any
): Promise<void> => {
  if (!token) return;
  // Local wishlist slice shape: [{ _id, userId, products: [{ productId }] }].
  // Normalize to a flat array of productId strings, defensively.
  let productIds: string[] = [];
  if (Array.isArray(localWishlist)) {
    productIds = localWishlist.flatMap((item: any) =>
      Array.isArray(item?.products)
        ? item.products.map((p: any) => p.productId).filter(Boolean)
        : typeof item === "string"
          ? [item]
          : item.productId
            ? [item.productId]
            : []
    );
  }
  for (const productId of productIds) {
    try {
      await axios.post(
        `${process.env.NEXT_PUBLIC_BASE_URL}/api/wishlist/add`,
        { jwt: token, productId }
      );
    } catch {
      // Keep merging remaining items even if one fails.
    }
  }
};
