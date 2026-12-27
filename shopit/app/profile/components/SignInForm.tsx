"use client";
import { setError } from "@/store/ui";
import { setCart, setUser } from "@/store/user";
import { handleSignin } from "../tools/handleSignin";
import { useState } from "react";
import { useDispatch } from "react-redux";
import { useSelector } from "react-redux";
import Cookies from "js-cookie";
import EyeIcon from "@/svg/eye.svg";
import Image from "next/image";
import { setIsLoggedIn } from "@/store/ui";
import { setWishlist } from "@/store/wishlist";
import { handleGetWishlist } from "@/app/wishlist/tools/handleWishlistRequests";

export interface PendingMerge {
  accountCart: { productId: string; quantity: number }[];
  accountWishlist: string[];
  localCart: { productId: string; quantity: number }[];
  localWishlist: string[];
}

export const SignInForm = ({
  onPendingMerge,
}: {
  onPendingMerge: (merge: PendingMerge) => void;
}) => {
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  // The dialog itself is rendered by the profile page — this component
  // unmounts the instant setUser flips the page to ProfileInfo, so a dialog
  // living here would never be seen. The page shows MergePrompt instead.
  const dispatch = useDispatch();
  const error = useSelector((state: any) => state.ui.error);
  const cart = useSelector((state: any) => state.user.cart);
  const localWishlist = useSelector((state: any) => state.wishlist.wishlist);
  const handleLogin = async () => {
    setIsLoading(true);
    const oldCart = cart;
    const res: any = await handleSignin(email, password);
    if (res.error) {
      dispatch(setError(res.error));
      setIsLoading(false);
      return;
    }
    Cookies.set("session", res.token, { expires: 24 });
    dispatch(setError(""));
    // handleSignin returns the RAW server response { user, token } — the
    // cart lives INSIDE user. (handleSession/handleSignup flatten it; this
    // one doesn't — the asymmetry is what caused the undefined.length crash.)
    const accountCart = (res.user?.cart ?? []) as { productId: string; quantity: number }[];
    // Snapshot the local sides BEFORE setUser wipes them: the server user
    // replaces the whole Redux state, guest cart and wishlist included.
    const guestCart = Array.isArray(oldCart) ? [...oldCart] : [];
    const guestWishlist = Array.isArray(localWishlist) ? [...localWishlist] : [];
    // Nothing local to ask about: keep the old silent path exactly as before.
    if (guestCart.length === 0 && guestWishlist.length === 0) {
      dispatch(setUser(res));
      dispatch(setIsLoggedIn(true));
      dispatch(setWishlist([]));
      dispatch(setCart(accountCart));
      setIsLoading(false);
      return;
    }
    // Something local: fetch the account wishlist for the dialog's comparison
    // lists. A failed fetch must not block the login — show the dialog with
    // an empty account wishlist side rather than stranding the user.
    let accountWishlist: string[] = [];
    const wl: any = await handleGetWishlist(res.token);
    if (!("error" in wl)) {
      accountWishlist = wl.products.map((p: any) => p._id);
    }
    // Hand the merge data to the page BEFORE setUser: the page renders
    // MergePrompt for as long as pendingMerge is set, and the dialog is
    // dismissed from THERE — not from this form, which unmounts the moment
    // the page flips to ProfileInfo.
    onPendingMerge({
      accountCart,
      accountWishlist,
      localCart: guestCart,
      localWishlist: guestWishlist,
    });
    dispatch(setUser(res));
    dispatch(setIsLoggedIn(true));
    setIsLoading(false);
  };
  return (
    <div>
      <div className="font-semibold text-lg mb-10">
        وارد حساب کاربری خود شوید
      </div>
      <div>
        <input
          type="text"
          className="w-full h-16 mb-8 p-4 border-[#d9d9d9;
] border "
          placeholder="آدرس ایمیل"
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>
      <div className="flex items-center mb-4">
        <input
          type={showPassword ? "text" : "password"}
          className="w-full h-16 p-4 border-[#d9d9d9;
] border "
          placeholder="رمز عبور"
          onChange={(e) => setPassword(e.target.value)}
        />
        <div
          className="mr-[-30px]"
          onClick={() => setShowPassword(!showPassword)}
        >
          <Image src={EyeIcon} alt="eye" />
        </div>
      </div>
      <div className="mb-4 justify-center items-center flex text-center font-semibold text-red-500 ">
        {error && <div className="text-red-500">{error}</div>}
      </div>
      <div className="flex items-center gap-2 mb-4 ">
        <input type="checkbox" />
        مرا به خاطر بسپار
      </div>
      <div className="text-blue-500 mb-8">رمز عبور خود را فراموش کرده اید؟</div>
      <button
        className={`w-full h-14 font-semibold bg-[#fcb800] text-lg ${
          isLoading ? "bg-gray-300" : ""
        }`}
        onClick={() => {
          setError("");
          handleLogin();
        }}
      >
        {isLoading ? "در حال ارسال..." : "ورود"}
      </button>
    </div>
  );
};
