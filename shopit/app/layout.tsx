import type { Metadata } from "next";
import "./globals.css";
import ReduxProvider from "@/components/reduxProvider";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Route from "@/components/Route";

export const metadata: Metadata = {
  title: "Shopit",
  description: "A shopping website built with next js",
  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon.ico",
    apple: "/apple-touch-icon.png",
    other: {
      rel: "apple-touch-icon-precomposed",
      url: "/apple-touch-icon-precomposed.png",
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={` antialiased font-sans`}>
        {/* One footer for every route — pages must not render their own.
            min-h-screen + flex-col: on short pages the child below grows to
            push the footer to the bottom, so the page's own background
            covers the viewport instead of the dark body showing through as
            a black gap. mb-10 keeps the footer off the page content. */}
        <ReduxProvider>
          <div className="min-h-screen flex flex-col">
            {/* min-h-[60vh]: on short pages main keeps a guaranteed white
                canvas so content never hugs the nav, while flex-1 + the
                wrapper's min-h-screen still pin the footer to the bottom. */}
            {/* Route: the site breadcrumb, mounted once for every page —
                same doctrine as the footer. It hides itself on "/" and on
                unknown segments (incl. /panel — the admin surface has its
                own chrome and nests a <main>, which must not contain a
                second breadcrumb <nav>). Pages must not render their own. */}
            {/* One navbar for every route, above the breadcrumb and the
                page — pages must not render their own (same doctrine as
                the footer). The order navbar → breadcrumb → content is
                fixed here, not per page. */}
            <Navbar />
            {/* bg-white, not bg-inherit: the body is #0a0a0a under dark
                prefers-color-scheme (globals.css), and since the navbar and
                breadcrumb moved into the layout, the page's own bg wrapper
                no longer covers the seam between chrome and content — the
                dark body bled through as a black gap on pages whose first
                child didn't reach the top of main (home). The layout owns
                the chrome, so the layout owns the canvas. */}
            <main className="flex-1 min-h-[85vh] bg-white">
              <Route />
              {children}
            </main>
            <Footer />
          </div>
        </ReduxProvider>
      </body>
    </html>
  );
}
