import { Request, Response } from "express";
import Product from "../models/Product";

// Get all products (public storefront list)
//input: page, category, search, limit, sort
//output: products:Product[], totalProducts:number, totalPages:number, currentPage:number
//
// Hidden products (admin-only flag) never reach the storefront, and the
// response is projected to storefront fields — comments, scores,
// soldCount and hidden are internal. Sort is whitelisted: an arbitrary
// string from the body must never reach the sort stage.
const STOREFRONT_PROJECTION =
  "id title price description pictureUrls categories tags info options available discountPercent discountEndsAt";

const SORT_KEYS: Record<string, Record<string, 1 | -1>> = {
  "price-asc": { price: 1 },
  "price-desc": { price: -1 },
};

export default async function getProducts(req: Request, res: Response) {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method not allowed" });
  }
  const { page, category, search, limit, sort } = req.body;

  const searchString = search || "";
  const categoryString = category || "";
  const pageNumber: number = Number(page as string) || 1;
  const limitNumber: number = Math.min(Number(limit as string) || 10, 60);

  try {
    const query: any = { hidden: { $ne: true } };
    if (searchString && searchString.trim() !== "") {
      // Regex-escape the user string — a search for "(" must not crash
      // the query with an invalid regular expression.
      const escaped = searchString.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      query.$or = [
        { title: { $regex: escaped, $options: "i" } },
        { description: { $regex: escaped, $options: "i" } },
      ];
    }
    if (categoryString && categoryString.trim() !== "") {
      // Case-insensitive exact match so Title-Case frontend values (e.g. "Electronics")
      // match lower-case stored values (e.g. "electronics") regardless of casing.
      query.categories = {
        $regex: new RegExp(`^${categoryString.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i"),
      };
    }
    const sortStage = SORT_KEYS[sort as string] ?? {};

    const products = await Product.find(query)
      .sort(sortStage)
      .skip((pageNumber - 1) * limitNumber)
      .limit(limitNumber)
      .select(STOREFRONT_PROJECTION);

    const totalProducts = await Product.countDocuments(query);

    return res.status(200).json({
      products,
      totalProducts,
      totalPages: Math.ceil(totalProducts / limitNumber),
      currentPage: pageNumber,
    });
  } catch (error) {
    res.status(500).json({ message: "Internal server error", error: error });
  }
}

// Get product by id
//input: productId
//output: product:Product
export async function getProductById(req: Request, res: Response) {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method not allowed" });
  }
  const { productId } = req.body;
  try {
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }
    return res.status(200).json(product);
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Internal server error", error: error });
  }
}

// Get products by ids
//input: productIds:string[]
//output: products:Product[]
export async function getProductsByIds(req: Request, res: Response) {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method not allowed" });
  }
  const productIds = req.body.ids;
  // Debug logging removed — request payloads don't belong in server logs.

  try {
    const products = await Product.find({ _id: { $in: productIds } });
    return res.status(200).json(products);
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Internal server error", error: error });
  }
}
