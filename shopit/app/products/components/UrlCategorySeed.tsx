"use client";
// Seeds the products-list filters from the URL on first mount:
//   ?category=<name>  → category filter (landing page's category cards)
//   ?search=<query>   → search query   (navbar's search box)
//   ?sort=<key>       → server-side sort (TopBar's dropdown)
// Lives alone (instead of inside the page) because useSearchParams forces
// a Suspense boundary in App Router — wrapping the whole page would break
// the lazy ProductsList's streaming fallback. Renders nothing.
import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useDispatch } from "react-redux";
import { setCategory, setPage, setSearch } from "@/store/productsList";
import { setSorting } from "@/store/ui";

export function UrlCategorySeed() {
  const searchParams = useSearchParams();
  const dispatch = useDispatch();

  useEffect(() => {
    let seeded = false;
    const category = searchParams?.get("category");
    if (category) {
      dispatch(setCategory(category));
      seeded = true;
    }
    const search = searchParams?.get("search");
    // The URL is the truth: a visit WITHOUT ?search= must CLEAR a stale
    // query, not leave the previous word frozen in Redux (and in the
    // navbar input, which rehydrates from it). Without this branch the
    // search term was immortal — it survived navigation forever.
    dispatch(setSearch(search ?? ""));
    if (search) seeded = true;
    const sort = searchParams?.get("sort");
    if (sort) {
      dispatch(setSorting(sort));
      seeded = true;
    }
    if (seeded) dispatch(setPage(1));
    // Only on first mount: later URL changes are owned by the components
    // that write them (sidebar, TopBar), not by this seeder.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}