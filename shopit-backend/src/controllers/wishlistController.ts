import { Request, Response } from "express";
import User from "../models/User";
import Wishlist, { IWishlist } from "../models/Wishlist";
import Product from "../models/Product";
import { authUser } from "../middleware/auth";

// All handlers here are mounted behind requireAuth in server.ts, so
// req.auth is guaranteed to be set. authUser is used to fail closed
// (401) if a handler is ever mounted without requireAuth.

// Every handler below wraps its DB work in try/catch -> 500, matching the
// repo idiom in ticketsController. An empty wishlist is never a 404: a new
// account simply has no document yet, and the frontend must not render that
// as an error (getWishlist answers 200 with [], removeFrom/clear answer 200
// idempotently).
export const addToWishlist = async (req: Request, res: Response) => {
  const { productId } = req.body;
  const auth = authUser(req, res);
  if (!auth) return;
  const userId = auth.userId;
  if (!productId) {
    return res.status(400).json({ message: "productId is required" });
  }
  try {
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    let wishlist: IWishlist | null = await Wishlist.findOne({ userId });
    if (!wishlist) {
      wishlist = await Wishlist.create({ userId, products: [{ productId }] });
    } else if (!wishlist.products.some((p) => p.productId === productId)) {
      wishlist.products.push({ productId });
      await wishlist.save();
    }
    return res
      .status(200)
      .json({ message: "Product added to wishlist", wishlist });
  } catch (error) {
    console.error("addToWishlist error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const removeFromWishlist = async (req: Request, res: Response) => {
  const { productId } = req.body;
  const auth = authUser(req, res);
  if (!auth) return;
  const userId = auth.userId;
  try {
    const wishlist: IWishlist | null = await Wishlist.findOne({ userId });
    if (!wishlist) {
      // No document means nothing to remove — an idempotent 200, and a 404
      // would leak whether a wishlist exists at all.
      return res
        .status(200)
        .json({ message: "Product removed from wishlist", wishlist: null });
    }
    wishlist.products = wishlist.products.filter(
      (item) => item.productId !== productId
    );
    await wishlist.save();
    return res
      .status(200)
      .json({ message: "Product removed from wishlist", wishlist });
  } catch (error) {
    console.error("removeFromWishlist error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const getWishlist = async (req: Request, res: Response) => {
  const auth = authUser(req, res);
  if (!auth) return;
  const userId = auth.userId;
  try {
    const wishlist: IWishlist | null = await Wishlist.findOne({ userId });
    // An empty wishlist is a 200 with an empty product list, never a 404:
    // "no document yet" is the normal state of a new account, and the
    // frontend must not render it as an error.
    if (!wishlist) {
      return res.status(200).json([]);
    }
    const productIds = wishlist.products.map((item) => item.productId);
    const products = await Product.find({ _id: { $in: productIds } });
    return res.status(200).json(products);
  } catch (error) {
    console.error("getWishlist error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const clearWishlist = async (req: Request, res: Response) => {
  const auth = authUser(req, res);
  if (!auth) return;
  const userId = auth.userId;
  try {
    const wishlist: IWishlist | null = await Wishlist.findOne({ userId });
    if (!wishlist) {
      // Already empty — clearing is idempotent.
      return res
        .status(200)
        .json({ message: "Wishlist cleared", wishlist: null });
    }
    wishlist.products = [];
    await wishlist.save();
    return res.status(200).json({ message: "Wishlist cleared", wishlist });
  } catch (error) {
    console.error("clearWishlist error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

// Same semantics as addToWishlist. Kept as a named alias so the route table
// documents intent (login merge vs. interactive add) while the behaviour
// lives in exactly one place.
export const UpdateWishlistAfterLogin = addToWishlist;
