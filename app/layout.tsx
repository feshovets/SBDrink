import type { Metadata, Viewport } from "next";
import { Caveat, Exo_2, Manrope } from "next/font/google";
import "./globals.css";
import { Snow } from "@/components/Snow";
import { Providers } from "@/components/Providers";
import { TelegramScript } from "@/components/TelegramScript";

// Text, numbers and the wordmark: one family, variable weight (closest match to the logo type).
const text = Manrope({
  variable: "--font-onest",
  subsets: ["latin", "cyrillic"],
});

// Handwritten face for the drinking tips.
const script = Caveat({
  variable: "--font-script",
  subsets: ["latin", "cyrillic"],
});

// Display face: only for the hero logo.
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
    <html lang="uk" className={`${text.variable} ${display.variable} ${script.variable} h-full antialiased`}>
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
