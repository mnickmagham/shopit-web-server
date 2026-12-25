import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import connectDB from "./config/db";
import signinController from "./controllers/signinController";
import signupController from "./controllers/signupController";
import getProducts, {
  getProductById,
  getProductsByIds,
} from "./controllers/productsController";
import { cartUpdate, newCart } from "./controllers/cartUpdate";
import {
  addToWishlist,
  clearWishlist,
  removeFromWishlist,
  getWishlist,
  UpdateWishlistAfterLogin,
} from "./controllers/wishlistController";
import { requireAuth } from "./middleware/auth";
import { requireAdmin, assertAdminConfig } from "./middleware/adminAuth";
import adminSigninController, {
  adminSessionController,
  adminSignoutController,
} from "./controllers/adminController";
import {
  listAdminProducts,
  getAdminCategories,
  updateAdminProducts,
  deleteAdminProduct,
} from "./controllers/adminProductsController";
import { requireOneOfAuth } from "./middleware/dualAuth";
import {
  createTicket,
  listTickets,
  getTicket,
  sendTicketMessage,
  markTicketRead,
  setTicketStatus,
} from "./controllers/ticketsController";
import getTopSellers from "./controllers/topSellersController";
import getHotOffers from "./controllers/hotOffersController";
import getTopCategories from "./controllers/topCategoriesController";
import { decayExpiredSales, seedDemoSales } from "./utils/saleTracker";
import { seedCategories } from "./utils/seedCategories";

dotenv.config();

const app = express();

// Enable CORS for your frontend (Vercel URL) and localhost
app.use(
  cors({
    origin: ["http://localhost:3000", "https://shopit-tau.vercel.app"], // Your frontend URL
    methods: "GET,POST",
    allowedHeaders: "Content-Type,Authorization",
  })
);

app.use(express.json()); // Parse incoming JSON requests

// Admin namespace check, before any route is defined: ADMIN_USERNAME and
// ADMIN_PASSWORD must exist and the password must be long enough. Throws at
// startup -- a boot crash beats a silent privilege escalation path.
assertAdminConfig();

// Connect to MongoDB
connectDB();

// Sales-window maintenance on boot: zero out counts older than 30 days, and
// seed deterministic demo sales once (only while no real sale signal exists)
// so the landing page's top-sellers strip is never empty in development.
// Failures here must not crash the API — log and continue serving.
decayExpiredSales()
  .then((decayed) => {
    if (decayed > 0) console.log(`[saleTracker] decayed ${decayed} products`);
    return seedDemoSales();
  })
  .then((seeded) => {
    if (seeded > 0) console.log(`[saleTracker] seeded demo sales for ${seeded} products`);
  })
  .catch((err) => console.error("[saleTracker] boot maintenance failed:", err));

// Category directory (English key → Persian display name) seeded on boot.
// Idempotent upserts — existing rows are never touched.
seedCategories()
  .then((seeded) => {
    if (seeded > 0) console.log(`[seedCategories] upserted ${seeded} categories`);
  })
  .catch((err) => console.error("[seedCategories] boot seeding failed:", err));

// Define API routes
app.get("/api/test", (req, res) => {
  res.send("API is running...");
});
app.post("/api/signin", signinController);
app.post("/api/signup", signupController);
app.post("/api/products", getProducts);
app.post("/api/product", getProductById);
// Authenticated routes: requireAuth verifies req.body.jwt and sets req.auth
app.post("/api/cart", requireAuth, cartUpdate);
app.post("/api/products/ids", getProductsByIds);
// Public top-sellers strip for the landing page (no auth — titles, prices
// and images only).
app.post("/api/products/top-sellers", getTopSellers);
// Public hot-offers strip (active discounts only — titles, prices, images,
// discountPercent, discountEndsAt).
app.post("/api/products/hot-offers", getHotOffers);
// Public top-categories strip for the landing page (no auth — category
// names, product/sales counts and one sample picture each).
app.post("/api/products/top-categories", getTopCategories);
app.post("/api/wishlist/add", requireAuth, addToWishlist);
app.post("/api/wishlist/remove", requireAuth, removeFromWishlist);
app.post("/api/wishlist/get", requireAuth, getWishlist);
app.post("/api/wishlist/clear", requireAuth, clearWishlist);
app.post("/api/cart/new", requireAuth, newCart);
app.post("/api/wishlist/update", requireAuth, UpdateWishlistAfterLogin);
// Admin routes. requireAdmin verifies req.body.adminToken against the
// in-memory per-login signing key, never a user secret. Deliberately NOT
// behind requireAuth: user session tokens carry no admin meaning here.
app.post("/api/admin/signin", adminSigninController);
app.post("/api/admin/session", requireAdmin, adminSessionController);
app.post("/api/admin/signout", requireAdmin, adminSignoutController);
// Admin inventory: list (includes hidden/unavailable), category dropdown,
// and the staged-edit confirm endpoint. Same requireAdmin gate as auth.
app.post("/api/admin/products/list", requireAdmin, listAdminProducts);
app.post("/api/admin/products/categories", requireAdmin, getAdminCategories);
app.post("/api/admin/products/update", requireAdmin, updateAdminProducts);
// Hard delete — irreversible, so it stands alone instead of hiding inside
// the batch update endpoint.
app.post("/api/admin/products/delete", requireAdmin, deleteAdminProduct);
// Support tickets. requireOneOfAuth accepts EITHER a customer `jwt` or an
// admin `adminToken` and normalises to req.actor; controllers enforce
// ownership/role from req.actor, never from the request body.
app.post("/api/tickets/create", requireOneOfAuth, createTicket);
app.post("/api/tickets/list", requireOneOfAuth, listTickets);
app.post("/api/tickets/get", requireOneOfAuth, getTicket);
app.post("/api/tickets/message", requireOneOfAuth, sendTicketMessage);
app.post("/api/tickets/read", requireOneOfAuth, markTicketRead);
app.post("/api/tickets/status", requireOneOfAuth, setTicketStatus);
app.listen(5000, () => {
  console.log("Server is running on port 5000");
});
// Export the app to be handled by Vercel
export default app;
