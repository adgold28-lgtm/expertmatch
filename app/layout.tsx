import type { Metadata } from "next";
import { Rubik, Josefin_Slab, Martian_Mono } from "next/font/google";
import "./globals.css";

// Body — warm, slightly rounded, readable at all sizes. Family-friendly without being childish.
const rubik = Rubik({ subsets: ["latin"], variable: "--font-sans" });

// Display — geometric slab serif. Feels like a market price board or a hardware store sign:
// sturdy, no-nonsense, and distinctive. Replaces the overused editorial-serif pattern.
const josefinSlab = Josefin_Slab({
  weight: ["600", "700"],
  subsets: ["latin"],
  variable: "--font-serif",
});

// Receipt/mono — purposeful monospace for prices, quantities, and all numerical content.
// Martian Mono has enough character to feel designed, not default.
const martianMono = Martian_Mono({
  weight: ["400", "600"],
  subsets: ["latin"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "BudgetBasket — Family Meal Plans from Real Walmart Products",
  description:
    "Enter your budget and family size to get a realistic meal plan built from real Walmart products.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body
        className={`${rubik.variable} ${josefinSlab.variable} ${martianMono.variable} font-sans antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
