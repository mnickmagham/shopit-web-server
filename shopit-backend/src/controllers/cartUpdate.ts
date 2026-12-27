import { Request, Response } from "express";
import Product from "../models/Product";
import User from "../models/User";
import { authUser } from "../middleware/auth";

// Upper bound on a single line's quantity. The frontend mirrors this with a
// +/- stepper; the server is the authority — a stored 500 is a data-entry
// mistake or an attack, never a legitimate order line.
export const MAX_QUANTITY = 99;

export async function cartUpdate(req: Request, res: Response) {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method not allowed" });
  }
  const { productId, quantity } = req.body;
  if (
    !productId ||
    typeof quantity !== "number" ||
    !Number.isInteger(quantity)
  ) {
    return res.status(400).json({ message: "Invalid request" });
  }
  if (quantity < 0 || quantity > MAX_QUANTITY) {
    return res
      .status(400)
      .json({ message: `Quantity must be between 0 and ${MAX_QUANTITY}` });
  }
  // userId comes from the verified JWT (requireAuth), never from the body.
  const auth = authUser(req, res);
  if (!auth) return;
  const userId = auth.userId;
  try {
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    let cart: { productId: string; quantity: number }[] = user.cart;
    if (quantity === 0) {
      cart = cart.filter((item) => item.productId !== productId);
    } else {
      const existingProduct = cart.find(
        (item) => item.productId === productId
      );
      if (existingProduct) {
        existingProduct.quantity = quantity;
        cart = cart.filter((item) => item.productId !== productId);
        cart.push(existingProduct);
      } else {
        cart.push({ productId, quantity });
      }
    }
    user.cart = cart;
    await user.save();
    return res.status(200).json({ message: "Cart updated", cart: user.cart });
  } catch (error) {
    console.error("cartUpdate error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

// Mounted behind requireAuth. Replaces the user's cart with the client's
// local cart after login (guest -> authenticated merge). The client builds
// the incoming array by concatenating the guest cart with the account cart
// WITHOUT deduplicating (SignInForm), so the same productId can arrive
// twice: collapse those into one line per product before storing.
export const newCart = async (req: Request, res: Response) => {
  const { cart } = req.body;
  if (!Array.isArray(cart)) {
    return res.status(400).json({ message: "cart must be an array" });
  }
  for (const item of cart) {
    if (
      typeof item !== "object" ||
      item === null ||
      typeof item.productId !== "string" ||
      !item.productId ||
      typeof item.quantity !== "number" ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 0 ||
      item.quantity > MAX_QUANTITY
    ) {
      return res.status(400).json({ message: "Invalid cart item" });
    }
  }
  const auth = authUser(req, res);
  if (!auth) return;
  const userId = auth.userId;
  try {
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    // One line per productId, quantities summed, order of first appearance.
    // The sum can exceed MAX_QUANTITY (99 + 99); the same ceiling the
    // stepper enforces applies here, and a zero/negative line is dropped.
    const merged = new Map<string, number>();
    for (const item of cart) {
      merged.set(
        item.productId,
        (merged.get(item.productId) ?? 0) + item.quantity
      );
    }
    user.cart = Array.from(merged, ([productId, quantity]) => ({
      productId,
      quantity: Math.min(quantity, MAX_QUANTITY),
    })).filter((item) => item.quantity > 0);
    await user.save();
    return res.status(200).json({ cart: user.cart });
  } catch (error) {
    console.error("newCart error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};
