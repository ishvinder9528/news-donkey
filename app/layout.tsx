import type { Metadata, Viewport } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { Suspense } from "react";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { SampleNotice } from "@/components/layout/sample-notice";
import { CurrentTabBar, TabBar } from "@/components/layout/tab-bar";
import { SearchDialog } from "@/components/search/search-dialog";
import { Toaster } from "@/components/ui/sonner";
import { site } from "@/config/site";
import "./globals.css";

const grotesk = Schibsted_Grotesk({ variable: "--font-grotesk", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name}: the latest news, updated hourly`, template: `%s | ${site.name}` },
  description: site.description,
  applicationName: site.name,
  openGraph: { type: "website", siteName: site.name, locale: "en_GB" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f4f6" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0d10" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${grotesk.variable} antialiased`} suppressHydrationWarning>
      <body className="flex min-h-dvh flex-col">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <a href="#main" className="sr-only z-50 rounded-full bg-hay px-5 py-3 font-semibold text-hay-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
            Skip to content
          </a>
          <Suspense>
            <SampleNotice />
          </Suspense>
          <Header />
          <main id="main" tabIndex={-1} className="flex-1 outline-none">{children}</main>
          <Footer />
          <Suspense fallback={<TabBar />}>
            <CurrentTabBar />
          </Suspense>
          <SearchDialog />
          <Toaster position="top-center" offset={92} mobileOffset={92} />
        </ThemeProvider>
      </body>
    </html>
  );
}
