import { topCategoryLabel } from "@/lib/categories";
import Link from "next/link";

// Product metadata block: categories (Persian labels via the shared
// map, each linking to the filtered products page), tags as chips, and
// the product code. The old version joined raw English category strings
// and showed the internal Mongo _id prominently — now categories are
// clickable and translated; the code stays but quiet, as a reference
// value admins and support actually use.
export default function ProductId({
  categories,
  id,
  tags,
}: {
  categories: string[];
  id: string;
  tags: string[];
}) {
  return (
    <div className="flex flex-col gap-3 text-sm">
      {categories.length > 0 && (
        <div className="flex items-start gap-2">
          <span className="font-semibold text-[#888] shrink-0 m-1">
            دسته‌بندی:
          </span>
          <div className="flex flex-wrap gap-2">
            {categories.map((category) => (
              <Link
                key={category}
                href={`/products?category=${encodeURIComponent(category)}`}
                className="text-xs font-semibold text-[#555] bg-[#f6f6f6] border border-[#eee] rounded-full px-3 py-1 hover:border-[#fcb800] hover:text-[#b8860b] transition-colors"
              >
                {topCategoryLabel({
                  _id: category,
                  productCount: 0,
                  soldTotal: 0,
                  picture: null,
                  sampleProductId: "",
                })}
              </Link>
            ))}
          </div>
        </div>
      )}

      {tags.length > 0 && (
        <div className="flex items-start gap-2">
          <span className="font-semibold text-[#888] shrink-0 m-1">
            برچسب‌ها:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {tags.map((tag) => (
              <span
                key={tag}
                className="text-xs text-[#999] bg-[#fafafa] border border-[#f0f0f0] rounded px-2 py-0.5"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="text-xs text-[#aaa]">
        کد محصول: <span dir="ltr">{id}</span>
      </div>
    </div>
  );
}