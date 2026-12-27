"use client";
import { setPage, setSearch } from "@/store/productsList";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useRouter, usePathname } from "next/navigation";

// Navbar search. One truth for the query: Redux holds it, the input
// rehydrates from it, and submitting writes ?search= to the products URL
// so refresh/share/back all restore the search (UrlCategorySeed reads it
// on mount). The category filter is deliberately NOT touched — search and
// category are orthogonal axes; combining them is a feature, not a bug.
//
// Styled like the landing page's fields: pill input on the gold navbar,
// dark round submit button, gold focus ring.
export default function Search() {
  const dispatch = useDispatch();
  const router = useRouter();
  const pathname = usePathname();
  // The active query from Redux — the input reflects what the products
  // page is actually filtering by, not a local ghost.
  const activeSearch = useSelector(
    (state: any) => state.productsList.search
  );
  const [searchValue, setSearchValue] = useState("");

  // Rehydrate when arriving on a page where Redux already holds a query
  // (e.g. navigating back from /products). The URL is the final arbiter:
  // if the current page carries ?search=, THAT wins over stale Redux.
  useEffect(() => {
    const urlSearch = new URLSearchParams(window.location.search).get("search");
    setSearchValue(urlSearch ?? activeSearch ?? "");
  }, [activeSearch, pathname]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const query = searchValue.trim();
    if (!query) {
      // An empty submit is now an explicit CLEAR: wipe the query from
      // Redux and strip ?search= from the URL. Previously this was a
      // no-op, which is why the old word clung to the input forever.
      if (!activeSearch && !searchValue) return; // truly nothing to clear
      setSearchValue("");
      dispatch(setSearch(""));
      dispatch(setPage(1));
      router.push("/products");
      return;
    }
    dispatch(setSearch(query));
    dispatch(setPage(1));
    router.push(`/products?search=${encodeURIComponent(query)}`);
  };

  return (
    <form
      role="search"
      onSubmit={submit}
      className="flex items-center w-full"
      dir="rtl"
    >
      <input
        type="search"
        aria-label="جستجوی محصولات"
        placeholder="جستجو..."
        value={searchValue}
        onChange={(e) => setSearchValue(e.target.value)}
        className="w-full h-9 sm:h-10 rounded-full border border-black/15 bg-white px-4 text-sm text-black placeholder:text-gray-500 outline-none focus:border-[#111] focus:ring-2 focus:ring-[#111]/20 transition-colors"
      />
      <button
        type="submit"
        aria-label="جستجو"
        className="shrink-0 -mr-8 h-9 sm:h-10 px-4 rounded-full bg-[#111] text-white text-sm font-bold hover:bg-black transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/50"
      >
        جستجو
      </button>
    </form>
  );
}