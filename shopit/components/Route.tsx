"use client";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";

// Site breadcrumb — mounted ONCE in the root layout (inside <main>, above
// the page). Pages must not render their own copy. It maps the pathname to
// Persian labels, hides itself on "/" and on any unknown segment (so a raw
// ObjectId can never reach the screen), and carries aria + JSON-LD so both
// screen readers and search engines see a real breadcrumb trail.

// Static route labels. Keys are exact segment matches; anything unknown
// renders nothing (see isKnown below).
const ROUTE_LABELS: Record<string, string> = {
  products: "محصولات",
  cart: "سبد خرید",
  wishlist: "علاقه‌ندی‌ها",
  profile: "حساب کاربری",
  tickets: "پشتیبانی",
};

const SEPARATOR = "/";

export default function Route() {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);

  // Product title for the detail segment — the ObjectId is an internal id,
  // never shown. The product page fetches the same product anyway, so this
  // is a cheap second read of data already in flight. Failures leave the
  // label empty: the trail then ends at the parent segment — degraded,
  // never broken.
  const [productTitle, setProductTitle] = useState<string | null>(null);
  const isProductDetail =
    segments.length === 2 && segments[0] === "products" && Boolean(segments[1]);

  useEffect(() => {
    if (!isProductDetail) return;
    const productId = segments[1];
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_BASE_URL}/api/product`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ productId }),
          }
        );
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && typeof data?.title === "string")
          setProductTitle(data.title);
      } catch {
        // Breadcrumb degradation is not an error state — stay silent.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isProductDetail, pathname]);

  // Home hides the breadcrumb entirely — "خانه /" pointing at itself is
  // noise. Unknown last segments (raw ids, mistyped urls) also hide it:
  // the 404 page speaks for itself.
  if (segments.length === 0) return null;
  const last = segments[segments.length - 1];
  const isKnown =
    (segments.length === 1 && Boolean(ROUTE_LABELS[last])) ||
    (segments.length === 2 &&
      segments[0] === "products" &&
      Boolean(productTitle));
  if (!isKnown) return null;

  const crumbs: { label: string; href: string | null }[] = [
    { label: "خانه", href: "/" },
  ];
  if (segments.length === 1) {
    crumbs.push({ label: ROUTE_LABELS[last], href: null });
  } else {
    crumbs.push({ label: ROUTE_LABELS[segments[0]], href: "/products" });
    crumbs.push({ label: productTitle as string, href: null });
  }

  // JSON-LD for search engines — mirrors the visual trail.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.label,
      ...(c.href
        ? { item: `${window.location.origin}${c.href}` }
        : {}),
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {/* Sits directly under the sticky gold navbar: a white-to-pale-yellow
          gradient so the bar reads as part of the header, not a gray strip
          bolted below it. The bottom border fades to match the gradient's
          end color instead of cutting a hard gray line. */}
      <nav
        aria-label="مسیر صفحه"
        className="bg-gradient-to-b from-white to-[#fffbe8] border-b border-[#f5ecc8]"
      >
        <ol
          dir="rtl"
          className="w-full md:w-4/5 mx-auto px-4 sm:px-0 h-12 flex items-center gap-2 text-sm text-[#666]"
        >
          {crumbs.map((crumb, i) => {
            const isLast = i === crumbs.length - 1;
            return (
              <li
                key={crumb.label}
                className="flex items-center gap-2 min-w-0"
              >
                {i > 0 && (
                  <span aria-hidden="true" className="text-[#bbb] select-none">
                    {SEPARATOR}
                  </span>
                )}
                {crumb.href && !isLast ? (
                  <Link
                    href={crumb.href}
                    className="font-bold text-[#111] hover:text-[#b07d00] transition-colors whitespace-nowrap"
                  >
                    {crumb.label}
                  </Link>
                ) : (
                  <span
                    aria-current={isLast ? "page" : undefined}
                    className={`truncate ${
                      isLast ? "font-bold text-[#111]" : ""
                    }`}
                    title={crumb.label}
                  >
                    {crumb.label}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </>
  );
}