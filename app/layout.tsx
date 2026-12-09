import type { Metadata, Viewport } from "next";
import { Exo_2, Manrope, Onest } from "next/font/google";
import "./globals.css";
import { Snow } from "@/components/Snow";
import { Providers } from "@/components/Providers";
import { TelegramScript } from "@/components/TelegramScript";

const text = Onest({
  variable: "--font-onest",
  subsets: ["latin", "cyrillic"],
});

// Wordmark face (closest match to the Scoutbytes logo type).
const brand = Manrope({
  variable: "--font-brand",
  subsets: ["latin", "cyrillic"],
  weight: ["700"],
});

// Display face: only for the logo and big numbers.
const display = Exo_2({
  variable: "--font-exo",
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
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uk" className={`${text.variable} ${display.variable} ${brand.variable} h-full antialiased`}>
      <body className="game-bg flex min-h-full flex-col">
        <Providers>
          <Snow />
          {children}
          <TelegramScript />
        </Providers>
      </body>
    </html>
  );
}
