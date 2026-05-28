import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://calebward.me"),
  title: {
    default: "Caleb Ward",
    template: "%s · Caleb Ward",
  },
  description:
    "Operational leader, builder of things, and resident of Charlottesville, VA.",
  openGraph: {
    title: "Caleb Ward",
    description:
      "Operational leader, builder of things, and resident of Charlottesville, VA.",
    url: "https://calebward.me",
    siteName: "Caleb Ward",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-brand-bg text-brand-text">
        <SiteNav />
        <main className="flex-1 w-full">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
