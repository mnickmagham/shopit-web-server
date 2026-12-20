import Product from "./Product";
import { CartProduct } from "../tools/handleCartRequests";

// input: items (products joined with their cart lines), per-line handlers
// Dumb list inside one card: rows divided by hairlines, like the tickets
// list. The page owns fetching and mutations.
export default function ProductList({
  items,
  updatingId,
  onQuantityChange,
  onDelete,
}: {
  items: { product: CartProduct; quantity: number }[];
  updatingId: string | null;
  onQuantityChange: (productId: string, quantity: number) => void;
  onDelete: (productId: string) => void;
}) {
  return (
    <section className="w-full bg-white border border-[#d1d1d1] rounded-md overflow-hidden divide-y divide-[#f0f0f0]">
      {items.map(({ product, quantity }) => (
        <Product
          key={product._id}
          item={product}
          quantity={quantity}
          updating={updatingId === product._id}
          onQuantityChange={onQuantityChange}
          onDelete={onDelete}
        />
      ))}
    </section>
  );
}