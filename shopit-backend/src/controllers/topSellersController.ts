import { Request, Response } from "express";
import Product from "../models/Product";
import { SALE_WINDOW_DAYS } from "../utils/saleTracker";

// Most-sold products in the trailing 30-day window, for the landing page's
// top-sellers strip. Public endpoint — no auth, no PII, prices and titles
// only (the same fields the products list already exposes publicly).
// input: limit?: number (capped at 20, default 5)
// output: { products: { _id, title, price, pictureUrls, soldCount }[], windowDays: number }
export default async function getTopSellers(req: Request, res: Response) {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  const limit = Math.min(Number(req.body?.limit) || 5, 20);

  try {
    const products = await Product.find({
      hidden: { $ne: true },
      soldCount: { $gt: 0 },
    })
      .sort({ soldCount: -1, _id: 1 })
      .limit(limit)
      .select("title price pictureUrls soldCount");

    return res.status(200).json({
      products,
      windowDays: SALE_WINDOW_DAYS,
    });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Internal server error", error: error });
  }
}