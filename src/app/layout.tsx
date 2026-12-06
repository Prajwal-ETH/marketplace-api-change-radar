import type { Metadata } from "next";
import "@fontsource-variable/instrument-sans";
import "./globals.css";
import { AppShell } from "@/components/shell/AppShell";
import { themeInitScript } from "@/lib/theme-script";

export const metadata: Metadata = {
  title: {
    default: "Marketplace API Change Radar",
    template: "%s · Change Radar",
  },
  description:
    "Track Shopify, Amazon SP-API and eBay API changes and see their business impact, deadlines and required actions.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} suppressHydrationWarning />
      </head>
      <body className="min-h-full" suppressHydrationWarning>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
