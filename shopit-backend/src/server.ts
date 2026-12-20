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
