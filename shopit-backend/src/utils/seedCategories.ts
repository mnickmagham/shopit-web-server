import Category from "../models/Category";

// Seeds the category directory with the known English/Persian pairs.
// Idempotent: upserts on the unique English name with $setOnInsert, so
// existing rows (possibly edited by an admin) are never touched and
// running on every boot is safe. Same pattern as saleTracker's boot jobs.
// output: number of upserts performed
export const seedCategories = async (): Promise<number> => {
  // Exactly the category strings the products carry today — verified
  // against the live API, not guessed. Listed grouped: electronics first
  // (phones → tablets → computers → audio → wearables → gaming →
  // accessories), then fashion (tops → bottoms → outerwear). The
  // endpoint sorts by sales, so this order is the directory's canonical
  // grouping, not the menu's display order.
  const known: { name: string; nameFa: string }[] = [
    { name: "electronics", nameFa: "لوازم الکترونیکی" },
    { name: "phones", nameFa: "موبایل" },
    { name: "tablets", nameFa: "تبلت" },
    { name: "computers", nameFa: "کامپیوتر" },
    { name: "audio", nameFa: "صوتی و تصویری" },
    { name: "wearables", nameFa: "ساعت هوشمند" },
    { name: "gaming", nameFa: "گیمینگ" },
    { name: "accessories", nameFa: "لوازم جانبی" },
    { name: "fashion", nameFa: "مد و پوشاک" },
    { name: "tops", nameFa: "پوشاک بالا تنه" },
    { name: "bottoms", nameFa: "پوشاک پایین تنه" },
    { name: "outerwear", nameFa: "پوشاک بیرونی" },
  ];

  let performed = 0;
  for (const category of known) {
    await Category.updateOne(
      { name: category.name },
      { $setOnInsert: { name: category.name, nameFa: category.nameFa } },
      { upsert: true }
    );
    performed++;
  }
  return performed;
};