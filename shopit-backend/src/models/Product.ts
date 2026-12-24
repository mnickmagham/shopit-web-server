import mongoose, { Schema, Document } from "mongoose";

interface IProduct extends Document {
  id: string;
  title: string;
  available: number;
  price: number;
  description: string;
  pictureUrls: string[];
  categories: string[];
  tags: string[];
  info: { infoTitle: string; info: string }[];
  options: string[];
  hidden: boolean;
  comments: { comment: string; commentedBy: string; date: string }[];
  scores: number[];
  // Sales tracking. There is no Order/checkout system yet, so "most sold in
  // the last 30 days" is computed from this counter: sales30d is incremented
  // on purchase and decayed by the cron in saleTracker.ts. Adding a real
  // checkout later should write here instead of inventing a parallel counter.
  soldCount: number;
  soldCountUpdatedAt: Date;
  // Discount. discountPercent is off (0) by default; when set (1-90) the
  // product shows a struck-through original price on the storefront's hot
  // offers strip. discountEndsAt is an optional expiry — past it, the
  // discount no longer renders. price stays the ORIGINAL price; the discount
  // is computed at display time so nothing is destructive.
  discountPercent: number;
  discountEndsAt: Date | null;
}

const productSchema: Schema = new Schema({
  id: { type: String, required: true },
  title: { type: String, required: true },
  available: { type: Number, required: true },
  price: { type: Number, required: true },
  description: { type: String },
  pictureUrls: [{ type: String }],
  categories: [{ type: String }],
  tags: [{ type: String }],
  info: [{ infoTitle: String, info: String }],
  options: [{ type: String }],
  // hidden is an admin-only flag: the storefront filters it out, the admin
  // list includes everything. Mongoose strict mode would silently drop it on
  // update until it lives in the schema.
  hidden: { type: Boolean, default: false },
  comments: [
    {
      comment: String,
      commentedBy: String,
      date: String,
    },
  ],
  scores: [{ type: Number }],
  soldCount: { type: Number, default: 0 },
  soldCountUpdatedAt: { type: Date, default: () => new Date() },
  discountPercent: { type: Number, default: 0, min: 0, max: 90 },
  discountEndsAt: { type: Date, default: null },
});

const Product = mongoose.model<IProduct>("Product", productSchema);
export default Product;
