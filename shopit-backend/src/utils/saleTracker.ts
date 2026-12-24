import Product from "../models/Product";

// "Most sold in the last 30 days" needs a number that decays. There is no
// Order/checkout collection in this repo yet, so soldCount on Product is the
// source of truth: purchase flows increment it, and this decay zeroes out
// counts whose last update is older than the window. When a real checkout
// lands, increment soldCount there — do not build a parallel counter.

export const SALE_WINDOW_DAYS = 30;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

// Decays soldCount to 0 for products whose soldCountUpdatedAt is older than
// the window. Idempotent — safe to run on every boot or on a cron schedule.
// output: number of products decayed
export const decayExpiredSales = async (): Promise<number> => {
  const cutoff = new Date(Date.now() - SALE_WINDOW_DAYS * MS_PER_DAY);
  const result = await Product.updateMany(
    { soldCount: { $gt: 0 }, soldCountUpdatedAt: { $lt: cutoff } },
    { $set: { soldCount: 0 } }
  );
  return result.modifiedCount ?? 0;
};

// Seeds demo sales data when the collection has no sale signal at all, so the
// storefront's top-sellers strip is never empty before real purchases exist.
// Only writes when EVERY product has soldCount 0 — once real sales happen it
// never touches the data again. Deterministic spread so ranks are stable.
// Also seeds demo discounts on the first few products so the hot-offers strip
// has something to show. Same guard: never runs once any discount exists.
// output: number of products seeded
export const seedDemoSales = async (): Promise<number> => {
  const anySales = await Product.exists({ soldCount: { $gt: 0 } });
  const anyDiscount = await Product.exists({ discountPercent: { $gt: 0 } });
  if (anySales && anyDiscount) return 0;

  const products = await Product.find({ hidden: { $ne: true } })
    .sort({ _id: 1 })
    .limit(20);
  if (products.length === 0) return 0;

  const now = new Date();
  let seeded = 0;
  for (let i = 0; i < products.length; i++) {
    const update: Record<string, unknown> = {};
    if (!anySales) {
      // Deterministic pseudo-random counts: 5..60, staggered so ranking is
      // stable across restarts. Timestamps kept inside the 30-day window.
      const count = 5 + ((i * 17) % 56);
      const daysAgo = (i * 3) % SALE_WINDOW_DAYS;
      update.soldCount = count;
      update.soldCountUpdatedAt = new Date(now.getTime() - daysAgo * MS_PER_DAY);
    }
    if (!anyDiscount && i < 4) {
      // First four visible products get demo discounts (10..40%), two of
      // them with a future expiry so the countdown renders.
      update.discountPercent = 10 + ((i * 10) % 31);
      update.discountEndsAt =
        i % 2 === 0
          ? new Date(now.getTime() + (3 + i) * MS_PER_DAY)
          : null;
    }
    if (Object.keys(update).length === 0) continue;
    await Product.updateOne({ _id: products[i]._id }, { $set: update });
    seeded++;
  }
  return seeded;
};