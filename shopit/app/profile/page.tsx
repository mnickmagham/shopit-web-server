"use client";
import { useDispatch, useSelector } from "react-redux";
import { ProfileInfo } from "./components/ProfileInfo";
import { SignInForm, PendingMerge } from "./components/SignInForm";
import { SignUpForm } from "./components/SignUpForm";
import MergePrompt from "./components/MergePrompt";
import { TopButtons } from "./components/TopButtons";
import Cookies from "js-cookie";
import { useEffect, useState } from "react";
import { handleSession } from "./tools/handleSession";
import { clearUser, setCart, setUser } from "@/store/user";
import { setIsLoggedIn } from "@/store/ui";
import { setWishlist } from "@/store/wishlist";

export default function Profile() {
  const dispatch = useDispatch();
  const session = Cookies.get("session");
  // Set by SignInForm right after a successful login that found local items.
  // The dialog lives HERE, not in the form: the form unmounts the moment
  // setUser flips this page to ProfileInfo, taking any in-form dialog with it.
  const [pendingMerge, setPendingMerge] = useState<PendingMerge | null>(null);

  const handleSessionCheck = async (token: string) => {
    const res: any = await handleSession(token);
    if (res.error) {
      dispatch(clearUser());
      return;
    }
    dispatch(setUser(res));
    Cookies.set("session", res.token);
    dispatch(setIsLoggedIn(true));
    // Session restore NEVER asks: the account is adopted as-is, any local
    // leftovers are simply replaced. The dialog belongs to the sign-in flow
    // only — asking here trapped logged-in users behind a modal on every visit.
    // handleSession returns { ...user, token } — the cart is at the top level.
    dispatch(setCart(res.cart ?? []));
  };

  useEffect(() => {
    (async () => {
      if (session && session !== "undefined") {
        await handleSessionCheck(session);
      }
    })();
    // Deliberately keyed on the cookie only: localCart/localWishlist change
    // as a result of this very check and must not re-trigger it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);
  const login = useSelector((state: any) => state.ui.loginSignup);
  const user = useSelector((state: any) => state.user);

  if (!user.token)
    return (
      <div className="bg-[#f1f1f1] min-h-[85vh]">
        <div
          className="flex flex-col max-w-[850px] mx-auto p-10 text-black items-center gap-20"
          dir="rtl"
        >
          <TopButtons />
          <div className="flex flex-col w-96 bg-[#fff] rounded-md p-8">
            {login ? (
              <SignInForm onPendingMerge={setPendingMerge} />
            ) : (
              <SignUpForm />
            )}
          </div>
        </div>
      </div>
    );

  return (
    <>
      {pendingMerge && (
        <MergePrompt
          localCart={pendingMerge.localCart}
          accountCart={pendingMerge.accountCart}
          localWishlist={pendingMerge.localWishlist}
          accountWishlist={pendingMerge.accountWishlist}
          onDone={(mergedCart) => {
            dispatch(setCart(mergedCart));
            // Both sides are resolved server-side (or declined and cleared
            // by MergePrompt's apply) — sync the local wishlist slice.
            dispatch(setWishlist([]));
            setPendingMerge(null);
          }}
        />
      )}
      <ProfileInfo />
    </>
  );
}
