import { createSlice } from "@reduxjs/toolkit";

interface UiSlice {
  isLoading: boolean;
  isLoggedIn: boolean;
  error: string;
  success: string;
  // Transient toast-style message with a client-side expiry timestamp
  // (0 = none). Consumers render it only while Date.now() < noticeExpiresAt.
  notice: string;
  noticeExpiresAt: number;
  loginSignup: boolean;
  productListShow: "col";
}

const initialState = {
  isLoading: false,
  isLoggedIn: false,
  error: "",
  success: "",
  notice: "",
  noticeExpiresAt: 0,
  loginSignup: true,
  productListShow: "col",
  sorting: "close",
};
const uiSlice = createSlice({
  name: "ui",
  initialState: initialState,
  reducers: {
    setIsLoading: (state, action) => {
      state.isLoading = action.payload;
    },
    setError: (state, action) => {
      state.error = action.payload;
    },
    // Transient messages (added to cart, added to wishlist, ...) live in
    // their own slot with a client-side expiry — ui.error stays the
    // persistent-form-error channel so sign-in failures aren't wiped by
    // a 3-second toast clock.
    setNotice: (state, action) => {
      state.notice = action.payload;
      state.noticeExpiresAt = action.payload ? Date.now() + 3000 : 0;
    },
    clearNotice: (state) => {
      state.notice = "";
      state.noticeExpiresAt = 0;
    },
    setIsLoggedIn: (state, action) => {
      state.isLoggedIn = action.payload;
    },
    setSuccess: (state, action) => {
      state.success = action.payload;
    },
    clearError: (state) => {
      state.error = "";
    },
    clearAll: (state) => {
      state.isLoading = false;
      state.error = "";
      state.success = "";
      state.isLoggedIn = false;
      state.productListShow = "col";
    },
    loginSignup: (state, action) => {
      state.loginSignup = action.payload;
    },
    setProductListShow: (state, action) => {
      state.productListShow = action.payload;
    },
    setSorting: (state, action) => {
      state.sorting = action.payload;
    },
  },
});

export const {
  setIsLoading,
  setError,
  setSuccess,
  setNotice,
  clearNotice,
  clearError,
  clearAll,
  setIsLoggedIn,
  loginSignup,
  setProductListShow,
  setSorting,
} = uiSlice.actions;
export default uiSlice.reducer;
