"use client";

import { useState } from "react";
import { useDispatch } from "react-redux";
import { setCart } from "@/store/user";
import { clearWishlist } from "@/store/wishlist";
import { setNotice } from "@/store/ui";
import { resolveLocalMerge } from "../tools/resolveLocalMerge";
import {
  CartItem,
  handleGetProductsByIds,
} from "@/app/cart/tools/handleCartRequests";

// The login merge dialog. Shown after sign-in (or session restore) when the
// browser still holds cart/wishlist items that the account may also have.
// The user chooses per side — cart and wishlist — via checkboxes, each with
// an expandable list of the products involved: local-only, account-only, or
// both, so duplicates are visible BEFORE deciding.
//
// Declining a side clears those local items (setCart([]) / clearWishlist()):
// a clean slate matching the account, and no ambush prompt on the next login.

interface MergeProduct {
  _id: string;
  title: string;
  price: number;
  pictureUrls: string[];
}

// One row in the expandable lists: which side(s) this product came from.
type Side = "local" | "account" | "both";

interface MergeRow {
  product: MergeProduct;
  side: Side;
  quantity: number; // guest quantity when it exists, else 0
}

// Joins ids to product details, tags each row with its side(s), and sorts
// duplicates ("both") to the top — the whole point of the list.
const buildRows = async (
  localIds: string[],
  accountIds: string[],
  quantityById: Map<string, number>
): Promise<MergeRow[]> => {
  const ids = Array.from(new Set([...localIds, ...accountIds]));
  if (ids.length === 0) return [];
  const res = await handleGetProductsByIds(ids);
  if ("error" in res) return [];
  const byId = new Map(res.products.map((p) => [p._id, p]));
  const localSet = new Set(localIds);
  const accountSet = new Set(accountIds);
  const rows: MergeRow[] = [];
  for (const id of ids) {
    const product = byId.get(id);
    if (!product) continue; // deleted product: nothing to show or decide
    const inLocal = localSet.has(id);
    const inAccount = accountSet.has(id);
    rows.push({
      product,
      side: inLocal && inAccount ? "both" : inLocal ? "local" : "account",
      quantity: quantityById.get(id) ?? 0,
    });
  }
  const order: Record<Side, number> = { both: 0, local: 1, account: 2 };
  return rows.sort((a, b) => order[a.side] - order[b.side]);
};

const SIDE_LABEL: Record<Side, string> = {
  both: "هر دو",
  local: "از این دستگاه",
  account: "در حساب کاربری",
};

const SIDE_CHIP: Record<Side, string> = {
  both: "bg-[#fdf3d7] text-[#8a6d0b]",
  local: "bg-[#e8f0fe] text-[#1a56b8]",
  account: "bg-[#e8e8ed] text-[#4a4a55]",
};

export interface MergePromptProps {
  localCart: CartItem[];
  accountCart: CartItem[];
  localWishlist: string[];
  accountWishlist: string[];
  // Called after the choice is applied; receives the fresh server cart.
  onDone: (cart: CartItem[]) => void;
}

export default function MergePrompt({
  localCart,
  accountCart,
  localWishlist,
  accountWishlist,
  onDone,
}: MergePromptProps) {
  const dispatch = useDispatch();
  const hasCart = localCart.length > 0;
  const hasWishlist = localWishlist.length > 0;

  const [combineCart, setCombineCart] = useState(hasCart);
  const [combineWishlist, setCombineWishlist] = useState(hasWishlist);
  const [openCart, setOpenCart] = useState(false);
  const [openWishlist, setOpenWishlist] = useState(false);
  const [cartRows, setCartRows] = useState<MergeRow[] | null>(null);
  const [wishlistRows, setWishlistRows] = useState<MergeRow[] | null>(null);
  const [busy, setBusy] = useState(false);

  // Lazy detail fetch on first expand — a collapsed list costs no request.
  const toggleCart = async () => {
    if (!openCart && cartRows === null) {
      setCartRows(
        await buildRows(
          localCart.map((i) => i.productId),
          accountCart.map((i) => i.productId),
          new Map(localCart.map((i) => [i.productId, i.quantity]))
        )
      );
    }
    setOpenCart(!openCart);
  };

  const toggleWishlist = async () => {
    if (!openWishlist && wishlistRows === null) {
      setWishlistRows(await buildRows(localWishlist, accountWishlist, new Map()));
    }
    setOpenWishlist(!openWishlist);
  };

  // One handler for both buttons: the checkboxes decide what merges; the
  // "بدون ترکیب" button simply unchecks both first. Declined side → local
  // slice cleared, per the agreed design.
  const apply = async (choices: { cart: boolean; wishlist: boolean }) => {
    setBusy(true);
    const res = await resolveLocalMerge(
      choices.cart && hasCart ? localCart : [],
      choices.wishlist && hasWishlist ? localWishlist : [],
      accountCart
    );
    setBusy(false);
    if ("error" in res) {
      dispatch(setNotice(res.error));
      return;
    }
    if (!choices.cart) dispatch(setCart([]));
    if (!choices.wishlist) dispatch(clearWishlist());
    dispatch(
      setNotice(
        choices.cart || choices.wishlist
          ? "با حساب کاربری ترکیب شد"
          : "محصولات محلی پاک شد"
      )
    );
    onDone(res.cart);
  };

  const renderList = (rows: MergeRow[] | null, withQuantity: boolean) => {
    if (rows === null) {
      return <div className="p-4 text-sm text-[#999]">در حال دریافت محصولات…</div>;
    }
    if (rows.length === 0) {
      return <div className="p-4 text-sm text-[#999]">محصولی برای نمایش نیست.</div>;
    }
    return (
      <ul className="divide-y divide-[#f0f0f0]">
        {rows.map(({ product, side, quantity }) => (
          <li key={product._id} className="flex items-center gap-3 p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={product.pictureUrls[0] || ""}
              alt={product.title}
              width={44}
              height={44}
              className="w-11 h-11 object-cover rounded-md border border-[#eee] shrink-0"
            />
            <span className="flex-1 min-w-0 truncate text-sm font-semibold text-[#222]">
              {product.title}
            </span>
            {withQuantity && quantity > 0 && (
              <span dir="ltr" className="text-xs text-[#777] shrink-0">
                ×{new Intl.NumberFormat("fa-IR").format(quantity)}
              </span>
            )}
            <span
              className={`text-[11px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${SIDE_CHIP[side]}`}
            >
              {SIDE_LABEL[side]}
            </span>
          </li>
        ))}
      </ul>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="ترکیب سبد و علاقه مندی ها"
      dir="rtl"
    >
      <div className="w-full max-w-md bg-[#fff] rounded-md p-6 flex flex-col gap-5 max-h-[85vh] overflow-y-auto">
        <div className="font-bold text-lg text-black">
          محصولاتی از این دستگاه دارید
        </div>
        <p className="text-sm text-[#777] leading-6">
          میخواهید این محصولاتی که قبل از ورود اضافه کرده بودید با حساب
          کاربری شما ترکیب شوند؟
        </p>

        {/* Cart side */}
        {hasCart && (
          <div className="border border-[#e5e5e5] rounded-md">
            <div className="flex items-center gap-3 p-3">
              <label className="flex items-center gap-3 flex-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={combineCart}
                  onChange={(e) => setCombineCart(e.target.checked)}
                  className="w-4 h-4 accent-[#fcb800]"
                />
                <span className="text-sm font-semibold text-black">
                  ترکیب سبد خرید
                </span>
              </label>
              <button
                type="button"
                onClick={() => void toggleCart()}
                className="text-xs font-semibold text-[#1a56b8] hover:underline"
              >
                {openCart ? "بستن لیست" : "نمایش محصولات"}
              </button>
            </div>
            {openCart && (
              <div className="border-t border-[#e5e5e5] max-h-48 overflow-y-auto">
                {renderList(cartRows, true)}
              </div>
            )}
          </div>
        )}

        {/* Wishlist side */}
        {hasWishlist && (
          <div className="border border-[#e5e5e5] rounded-md">
            <div className="flex items-center gap-3 p-3">
              <label className="flex items-center gap-3 flex-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={combineWishlist}
                  onChange={(e) => setCombineWishlist(e.target.checked)}
                  className="w-4 h-4 accent-[#fcb800]"
                />
                <span className="text-sm font-semibold text-black">
                  ترکیب لیست علاقه مندی ها
                </span>
              </label>
              <button
                type="button"
                onClick={() => void toggleWishlist()}
                className="text-xs font-semibold text-[#1a56b8] hover:underline"
              >
                {openWishlist ? "بستن لیست" : "نمایش محصولات"}
              </button>
            </div>
            {openWishlist && (
              <div className="border-t border-[#e5e5e5] max-h-48 overflow-y-auto">
                {renderList(wishlistRows, false)}
              </div>
            )}
          </div>
        )}

        <div className="flex gap-3">
          <button
            type="button"
            onClick={() =>
              void apply({ cart: combineCart, wishlist: combineWishlist })
            }
            disabled={busy}
            className="flex-1 h-12 font-bold bg-[#fcb800] hover:bg-[#f0ad00] disabled:bg-gray-300 transition-colors text-black rounded-md"
          >
            {busy ? "در حال پردازش…" : "تأیید"}
          </button>
          <button
            type="button"
            onClick={() => void apply({ cart: false, wishlist: false })}
            disabled={busy}
            className="flex-1 h-12 font-semibold border border-[#d9d9d9] text-[#555] hover:bg-[#f7f7f7] disabled:opacity-50 transition-colors rounded-md"
          >
            ادامه بدون ترکیب
          </button>
        </div>
      </div>
    </div>
  );
}