import type { Metadata, Viewport } from "next";
import { Exo_2 } from "next/font/google";
import "./globals.css";
import { Snow } from "@/components/Snow";

const display = Exo_2({
  variable: "--font-display",
  subsets: ["latin", "cyrillic"],
  weight: ["400", "600", "800", "900"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: "ScoutBytes × Christmas Drinks 🎄",
  description: "Різдвяна таблиця лідерів від ScoutBytes. Drink up, it's Christmas!",
};

export const viewport: Viewport = {
  themeColor: "#180c07",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uk" className={`${display.variable} h-full antialiased`}>
      <body className="game-bg flex min-h-full flex-col">
        <Snow />
        {children}
      </body>
    </html>
  );
}
