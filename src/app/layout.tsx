import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { Inter, JetBrains_Mono, Newsreader } from "next/font/google";
import "katex/dist/katex.min.css";
import "./globals.css";
import { SiteFooter, SiteHeader, ThemeSync } from "@/components/layout/SiteHeader";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const newsreader = Newsreader({ variable: "--font-newsreader", subsets: ["latin"], style: ["normal", "italic"] });
const mono = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Math in Motion — Mathematical Intelligence Studio", template: "%s · Math in Motion" },
  description: "See the invisible. Understand the abstract. A living laboratory for mathematics, machine intelligence, and creative discovery.",
};

export const viewport: Viewport = {
  themeColor: "#0B1410",
};

// Applies the saved theme before first paint to avoid a flash of the wrong theme.
const themeScript = `try{var s=JSON.parse(localStorage.getItem('mim.settings.v1')||'{}').state||{};if(s.theme)document.documentElement.dataset.theme=s.theme;}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-theme="forest" className={`${inter.variable} ${newsreader.variable} ${mono.variable} h-full`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-full flex-col">
        <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:bg-surface focus:px-3 focus:py-2">
          Skip to content
        </a>
        <ThemeSync />
        <SiteHeader />
        <div id="content" className="flex flex-1 flex-col">
          {children}
        </div>
        <SiteFooter />
        <Analytics />
      </body>
    </html>
  );
}
