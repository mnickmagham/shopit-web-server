import { Request, Response } from "express";
import Product from "../models/Product";

// "Best categories of the month" for the landing page. Aggregated from the
// Product collection itself — categories live as strings on products, there
// is no Category collection. Ranked by 30-day sales (soldCount, maintained
// by saleTracker), product count as the tie-breaker. Public endpoint — no
// auth, no PII: category name, counts, one sample product's picture and id.
// input: limit?: number (capped at 12, default 6 — the landing grid holds 6)
// output: { categories: { _id, productCount, soldTotal, picture, sampleProductId }[] }
export default async function getTopCategories(req: Request, res: Response) {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  const limit = Math.min(Number(req.body?.limit) || 6, 12);

  try {
    const categories = await Product.aggregate([
      { $match: { hidden: { $ne: true } } },
      { $unwind: "$categories" },
      {
        $group: {
          _id: "$categories",
          productCount: { $sum: 1 },
          soldTotal: { $sum: "$soldCount" },
          picture: { $first: { $arrayElemAt: ["$pictureUrls", 0] } },
          sampleProductId: { $first: "$_id" },
        },
      },
      { $sort: { soldTotal: -1, productCount: -1, _id: 1 } },
      { $limit: limit },
      // Join the Category directory so the response can carry the Persian
      // display name. leftJoin semantics: a category missing from the
      // directory (never seeded) still surfaces with nameFa: null — the
      // frontend falls back to the English name in that case.
      // Case-insensitive match: category strings have drifted in casing
      // before ("Electronics" vs "electronics"), so the join compares
      // lowercased values rather than byte-exact ones. $limit: 1 inside
      // the pipeline is the belt-and-braces guard: even if a duplicate
      // row ever slips into the directory, one category can only ever
      // match once — no double-printed menu entries.
      {
        $lookup: {
          from: "categories",
          let: { categoryName: "$_id" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $eq: [{ $toLower: "$name" }, { $toLower: "$$categoryName" }],
                },
              },
            },
            { $limit: 1 },
          ],
          as: "categoryInfo",
        },
      },
      { $unwind: { path: "$categoryInfo", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 1,
          productCount: 1,
          soldTotal: 1,
          picture: 1,
          sampleProductId: 1,
          nameFa: "$categoryInfo.nameFa",
        },
      },
    ]);

    return res.status(200).json({ categories });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Internal server error", error: error });
  }
}