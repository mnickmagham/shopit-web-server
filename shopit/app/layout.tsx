import type { Metadata } from "next";
import "./globals.css";
import ReduxProvider from "@/components/reduxProvider";
import Footer from "@/components/Footer";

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
            <main className="flex-1 min-h-[85vh] bg-inherit">{children}</main>
            <Footer />
          </div>
        </ReduxProvider>
      </body>
    </html>
  );
}
