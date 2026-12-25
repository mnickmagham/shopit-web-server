import axios from "axios";

// Shared category knowledge for the storefront. The DB stores English
// category names on products (Electronics, Fashion, ...); these Persian
// labels are the storefront voice. A category missing from the map falls
// back to its raw DB name — an honest English word beats a wrong
// translation. Used by the landing page's best-categories section and the
// navbar's sandwich menu.

// Keys are the lowercase forms of the category strings the DB actually
// stores (see seedCategories.ts on the backend — same list, verified
// against live data). Lookup is case-insensitive so "Electronics" and
// "electronics" both resolve.
const CATEGORY_LABELS: Record<string, string> = {
  electronics: "لوازم الکترونیکی",
  phones: "موبایل",
  tablets: "تبلت",
  computers: "کامپیوتر",
  audio: "صوتی و تصویری",
  wearables: "ساعت هوشمند",
  gaming: "گیمینگ",
  accessories: "لوازم جانبی",
  fashion: "مد و پوشاک",
  tops: "پوشاک بالا تنه",
  bottoms: "پوشاک پایین تنه",
  outerwear: "پوشاک بیرونی",
};

export const categoryLabel = (name: string): string =>
  CATEGORY_LABELS[name.toLowerCase()] ?? name;

export interface TopCategory {
  _id: string;
  productCount: number;
  soldTotal: number;
  picture: string | null;
  sampleProductId: string;
  // Persian display name from the Category directory (DB). Null when the
  // category was never seeded — callers fall back to the label map.
  nameFa?: string | null;
}

// Display name for a category row: the DB's Persian name wins, the local
// map is the fallback for categories missing from the directory.
export const topCategoryLabel = (category: TopCategory): string =>
  category.nameFa || CATEGORY_LABELS[category._id] || category._id;

// Real categories ranked by 30-day sales, from the public endpoint.
// output: TopCategory[] | { error: string }
export const fetchTopCategories = async (
  limit = 6
): Promise<TopCategory[] | { error: string }> => {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;
    const res = await axios.post(`${baseUrl}/api/products/top-categories`, {
      limit,
    });
    return (res.data.categories ?? []) as TopCategory[];
  } catch {
    return { error: "خطا در برقراری ارتباط" };
  }
};