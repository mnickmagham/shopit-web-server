import { createSlice } from "@reduxjs/toolkit";
// The local wishlist is a flat list of product id strings — that is what
// AddToWishlistBtn dispatches and what mergeWishlistToDb consumes on login.
// The old type claimed an array of wishlist documents; it was fiction, and
// mergeWishlistToDb carried three defensive branches guessing the shape
// because the type couldn't be trusted.
interface WishlistState {
  wishlist: string[];
}

const initialState: WishlistState = {
  wishlist: [],
};

const wishlistSlice = createSlice({
  name: "wishlist",
  initialState: initialState,
  reducers: {
    setWishlist: (state, action) => {
      state.wishlist = action.payload;
    },
    addToWishlist: (state, action) => {
      state.wishlist = [...state.wishlist, action.payload];
    },
    removeFromWishlist: (state, action) => {
      // payload is a productId string (the slice holds strings, not docs).
      state.wishlist = state.wishlist.filter((item) => item !== action.payload);
    },
    clearWishlist: (state) => {
      state.wishlist = [];
    },
  },
});

export const { setWishlist, addToWishlist, removeFromWishlist, clearWishlist } =
  wishlistSlice.actions;
export default wishlistSlice.reducer;
