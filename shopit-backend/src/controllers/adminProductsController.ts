import { Request, Response } from "express";
import Product from "../models/Product";

// Admin product management. Deliberately separate from the public
// productsController: the admin list includes hidden and unavailable items
// the storefront never shows, and updates run through a single validated
// batch endpoint so the panel can stage edits and confirm them in one call.
// Every route here is mounted behind requireAdmin in server.ts.

// List products for the admin inventory table.
// input: page, category, search, availableOnly
// output: products, totalProducts, totalPages, currentPage
export async function listAdminProducts(req: Request, res: Response) {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method not allowed" });
  }
  const { page, category, search, availableOnly } = req.body ?? {};

  const searchString = typeof search === "string" ? search : "";
  const categoryString = typeof category === "string" ? category : "";
  const pageNumber: number = Number(page) || 1;
  const limitNumber: number = Number(req.body?.limit) || 10;

  try {
    const query: Record<string, unknown> = {};
    if (searchString.trim() !== "") {
      query.$or = [
        { title: { $regex: searchString, $options: "i" } },
        { description: { $regex: searchString, $options: "i" } },
      ];
    }
    if (categoryString.trim() !== "") {
      // Same case-insensitive exact match as the public endpoint, so the
      // dropdown values and stored values agree regardless of casing.
      query.categories = {
        $regex: new RegExp(
          `^${categoryString.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
          "i"
        ),
      };
    }
    if (availableOnly) {
      // available is a truthiness flag in this schema (1/0 in old rows,
      // true/false in new); both spellings of "unavailable" count.
      query.available = { $in: [0, false] };
    }

    const products = await Product.find(query)
      .sort({ title: 1 })
      .skip((pageNumber - 1) * limitNumber)
      .limit(limitNumber);

    const totalProducts = await Product.countDocuments(query);

    return res.status(200).json({
      products,
      totalProducts,
      totalPages: Math.ceil(totalProducts / limitNumber),
      currentPage: pageNumber,
    });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Internal server error", error: error });
  }
}

// Distinct category values for the filter dropdown. Derived from the
// products themselves — there is no category collection in this schema.
// output: categories: string[]
export async function getAdminCategories(req: Request, res: Response) {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method not allowed" });
  }
  try {
    const categories = await Product.distinct("categories");
    return res.status(200).json({ categories: (categories as string[]).sort() });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Internal server error", error: error });
  }
}

// Field-level validator for one product patch. Unknown fields are rejected
// (typo protection — a patch meant for `title` never lands in `tag`), every
// field is type-checked, and numeric bounds are enforced. Returns the
// cleaned patch or a human-readable reason.
function validatePatch(
  patch: unknown
): { ok: true; patch: Record<string, unknown> } | { ok: false; reason: string } {
  if (typeof patch !== "object" || patch === null || Array.isArray(patch)) {
    return { ok: false, reason: "patch must be an object" };
  }
  const input = patch as Record<string, unknown>;
  const allowed: Record<string, (v: unknown) => boolean> = {
    title: (v) => typeof v === "string" && v.trim() !== "",
    available: (v) => typeof v === "boolean" || v === 0 || v === 1,
    hidden: (v) => typeof v === "boolean",
    price: (v) => typeof v === "number" && Number.isFinite(v) && v >= 0,
    description: (v) => typeof v === "string",
    pictureUrls: (v) =>
      Array.isArray(v) && v.every((u) => typeof u === "string"),
    categories: (v) =>
      Array.isArray(v) && v.every((c) => typeof c === "string"),
    tags: (v) => Array.isArray(v) && v.every((t) => typeof t === "string"),
    options: (v) => Array.isArray(v) && v.every((o) => typeof o === "string"),
    info: (v) =>
      Array.isArray(v) &&
      v.every(
        (i) =>
          typeof i === "object" &&
          i !== null &&
          typeof (i as Record<string, unknown>).infoTitle === "string" &&
          typeof (i as Record<string, unknown>).info === "string"
      ),
    discountPercent: (v) =>
      typeof v === "number" &&
      Number.isInteger(v) &&
      v >= 0 &&
      v <= 90,
    discountEndsAt: (v) =>
      v === null ||
      (typeof v === "string" && v !== "" && !Number.isNaN(Date.parse(v))) ||
      v instanceof Date,
  };

  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    const check = allowed[key];
    if (!check) {
      return { ok: false, reason: `unknown field: ${key}` };
    }
    if (!check(value)) {
      return { ok: false, reason: `invalid value for: ${key}` };
    }
    clean[key] = value;
  }
  if (Object.keys(clean).length === 0) {
    return { ok: false, reason: "patch is empty" };
  }
  return { ok: true, patch: clean };
}

// The confirm endpoint: applies a staged batch of product edits in one call.
// Each item is validated independently — one bad patch is reported in
// `failed` and never blocks or rolls back the others; the response tells
// the truth about what landed.
// input: changes: [{ id: string, patch: {...} }]
// output: updated: Product[], failed: [{ id, reason }]
export async function updateAdminProducts(req: Request, res: Response) {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method not allowed" });
  }
  const { changes } = req.body ?? {};

  if (
    !Array.isArray(changes) ||
    changes.length === 0 ||
    changes.some(
      (c) =>
        typeof c !== "object" ||
        c === null ||
        typeof (c as { id?: unknown }).id !== "string" ||
        (c as { id?: unknown }).id === ""
    )
  ) {
    return res
      .status(400)
      .json({ message: "changes must be a non-empty array of { id, patch }" });
  }

  const updated: unknown[] = [];
  const failed: { id: string; reason: string }[] = [];

  try {
    for (const change of changes as { id: string; patch: unknown }[]) {
      const validation = validatePatch(change.patch);
      if (!validation.ok) {
        failed.push({ id: change.id, reason: validation.reason });
        continue;
      }
      const product = await Product.findByIdAndUpdate(change.id, validation.patch, {
        new: true,
      });
      if (!product) {
        failed.push({ id: change.id, reason: "product not found" });
        continue;
      }
      updated.push(product);
    }
    return res.status(200).json({ updated, failed });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Internal server error", error: error });
  }
}

// Hard delete of a single product. Deliberately its own endpoint, not part
// of the batch update: deletion is irreversible, so the panel routes it
// through the typed-confirmation dialog and the response says plainly what
// is gone.
// input: id: string
// output: { message, id } on success; 404 when nothing matches
export async function deleteAdminProduct(req: Request, res: Response) {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method not allowed" });
  }
  const { id } = req.body ?? {};
  if (typeof id !== "string" || id === "") {
    return res.status(400).json({ message: "id must be a non-empty string" });
  }
  try {
    const removed = await Product.findByIdAndDelete(id);
    if (!removed) {
      return res.status(404).json({ message: "Product not found" });
    }
    return res.status(200).json({ message: "Product deleted", id });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Internal server error", error: error });
  }
}