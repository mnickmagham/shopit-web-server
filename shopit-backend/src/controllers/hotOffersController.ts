import { Request, Response } from "express";
import Product from "../models/Product";

// Active-discount products for the landing page's "پیشنهاد شگفت‌انگیز" strip.
// A product is a hot offer when: not hidden, available, discountPercent > 0,
// and (if set) discountEndsAt is in the future. Expired discounts are simply
// excluded — no cron needed, the query does the filtering.
// input: limit?: number (capped at 12, default 4)
// output: { products: HotOffer[], serverTime: string }
type HotOffer = {
  _id: string;
  title: string;
  price: number;
  pictureUrls: string[];
  discountPercent: number;
  discountEndsAt: Date | null;
  // finalPrice = price * (100 - discountPercent) / 100, rounded to integers.
  // Computed here so the frontend never does discount math.
  finalPrice: number;
};

export default async function getHotOffers(req: Request, res: Response) {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  const limit = Math.min(Number(req.body?.limit) || 4, 12);
  const now = new Date();

  try {
    const products = await Product.find({
      hidden: { $ne: true },
      // available is a truthiness flag in this schema (1/0 in old rows,
      // true/false in new); exclude both spellings of "unavailable".
      available: { $nin: [0, false] },
      discountPercent: { $gt: 0 },
      $or: [{ discountEndsAt: null }, { discountEndsAt: { $gt: now } }],
    })
      .sort({ discountPercent: -1, _id: 1 })
      .limit(limit)
      .select("title price pictureUrls discountPercent discountEndsAt");

    const offers: HotOffer[] = products.map((p) => ({
      _id: String(p._id),
      title: p.title,
      price: p.price,
      pictureUrls: p.pictureUrls ?? [],
      discountPercent: p.discountPercent,
      discountEndsAt: p.discountEndsAt ?? null,
      finalPrice: Math.round((p.price * (100 - p.discountPercent)) / 100),
    }));

    return res.status(200).json({ products: offers, serverTime: now.toISOString() });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Internal server error", error: error });
  }
}