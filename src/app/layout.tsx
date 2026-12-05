import type { Metadata, Viewport } from "next";
import { Noto_Sans_Ethiopic, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });
const ethiopic = Noto_Sans_Ethiopic({ variable: "--font-noto-ethiopic", subsets: ["ethiopic"], weight: ["400", "500", "700"] });

// Neutral title and metadata on purpose: on a shared device the tab, history and
// home-screen icon all read "Calculator".
export const metadata: Metadata = {
  title: "Calculator",
  description: "Calculator",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export const viewport: Viewport = { themeColor: "#000000", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="am">
      <body className={`${jakarta.variable} ${ethiopic.variable} antialiased`}>{children}</body>
    </html>
  );
}
