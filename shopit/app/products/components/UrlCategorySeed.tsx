"use client";
// Seeds the products-list category filter from ?category= in the URL.
// Lives alone (instead of inside the page) because useSearchParams forces
// a Suspense boundary in App Router — wrapping the whole page would break
// the lazy ProductsList's streaming fallback. Renders nothing.
import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useDispatch } from "react-redux";
import { setCategory, setPage } from "@/store/productsList";

export function UrlCategorySeed() {
  const searchParams = useSearchParams();
  const dispatch = useDispatch();

  useEffect(() => {
    const category = searchParams?.get("category");
    if (category) {
      dispatch(setCategory(category));
      dispatch(setPage(1));
    }
    // Only on first mount: a later URL edit (none exist in this app yet)
    // must not fight the sidebar's own filter clicks.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}