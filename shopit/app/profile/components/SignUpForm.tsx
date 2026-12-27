"use client";
import { clearError, setError, setSuccess, setIsLoggedIn } from "@/store/ui";

import { useState } from "react";
import { useDispatch } from "react-redux";
import { useSelector } from "react-redux";
import { handleSignup } from "../tools/handleSignup";
import { setCart, setUser } from "@/store/user";
import Cookies from "js-cookie";
import EyeIcon from "@/svg/eye.svg";
import Image from "next/image";
import LoadingSvg from "@/svg/loading.svg";
import { setWishlist } from "@/store/wishlist";
import { resolveLocalMerge } from "../tools/resolveLocalMerge";
export const SignUpForm = () => {
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [showLoader, setShowLoader] = useState<boolean>(false);
  const dispatch = useDispatch();
  const success = useSelector((state: any) => state.ui.success);
  const error = useSelector((state: any) => state.ui.error);
  const localWishlist = useSelector((state: any) => state.wishlist.wishlist);
  const localCart = useSelector((state: any) => state.user.cart);

  const handleSignUp = async () => {
    setIsLoading(true);
    // Snapshot the local sides BEFORE setUser: the server user replaces the
    // whole Redux state, and with it the guest cart/wishlist we must merge.
    const guestCart = Array.isArray(localCart) ? [...localCart] : [];
    const guestWishlist = Array.isArray(localWishlist) ? [...localWishlist] : [];
    const res: any = await handleSignup(email, password);
    if (res.error) {
      dispatch(setError(res.error));
      setIsLoading(false);
      return;
    }
    Cookies.set("session", res.token, { expires: 24 });
    dispatch(setSuccess("کاربر با موفقیت ایجاد شد"));
    dispatch(setError(""));
    setIsLoading(false);
    setShowLoader(true);
    const { promise, resolve } = Promise.withResolvers<void>();
    setTimeout(resolve, 2000);
    await promise;
    dispatch(setUser(res));
    dispatch(setIsLoggedIn(true));
    // Signup creates a NEW account — its cart and wishlist are empty by
    // definition, so there is nothing to ask about: move both guest sides
    // over silently (the user's rule). resolveLocalMerge with an empty
    // accountCart is exactly "push the guest sides to the server".
    // The merged cart is the FINAL state — do NOT re-dispatch res.cart here:
    // the new account's cart is [] and would wipe the merge we just did.
    const merged = await resolveLocalMerge(guestCart, guestWishlist, []);
    if (!("error" in merged)) dispatch(setCart(merged.cart));
    dispatch(setWishlist([]));
    setIsLoading(false);
  };

  return (
    <div>
      <div className="font-semibold text-lg mb-10">ثبت نام</div>
      <div className="gap-4 flex flex-col mb-6">
        <div>
          <input
            type="text"
            className="w-full h-16 p-4 border-[#d9d9d9;
] border "
            placeholder="آدرس ایمیل"
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="flex items-center">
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
        {success && (
          <div className="text-green-500 flex items-center gap-2">
            {success}
            {showLoader && (
              <Image
                src={LoadingSvg}
                alt="loading"
                width="20"
                height="20"
                style={{ animation: "spin 1s linear infinite" }}
              />
            )}
          </div>
        )}
        {error && <div className="text-red-500">{error}</div>}
      </div>
      <div className="font-semibold text-gray-400 mb-10">
        اطلاعات شخصی شما برای پردازش سفارش شما استفاده می‌شود، و پشتیبانی از
        تجربه شما در این وبسایت، و برای اهداف دیگری که در
        <span className="text-blue-500">سیاست حفظ حریم خصوصی</span> توضیح داده
        شده است.
      </div>
      <div>
        <button
          className="w-full bg-[#fcb800] h-14 font-semibold text-lg"
          onClick={() => {
            dispatch(clearError());
            handleSignUp();
          }}
        >
          {isLoading ? "در حال ثبت نام..." : "عضویت"}
        </button>
      </div>
    </div>
  );
};
