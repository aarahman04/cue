import type { Metadata, Viewport } from "next";
import { Gabarito, Sansita_Swashed, Shantell_Sans } from "next/font/google";
import "./globals.css";

const gabarito = Gabarito({ variable: "--font-gabarito", subsets: ["latin"] });
const sansita = Sansita_Swashed({ variable: "--font-sansita", subsets: ["latin"] });
const shantell = Shantell_Sans({ variable: "--font-shantell", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Cue: YouTube release kits for songs and short films",
  description:
    "Describe a song or short film and get editable YouTube titles, a description and hashtags.",
};

export const viewport: Viewport = { themeColor: "#a7d4e4" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${gabarito.variable} ${sansita.variable} ${shantell.variable}`}>
      <body className="bg-sheet font-sans text-base leading-normal text-ink antialiased">
        {children}
      </body>
    </html>
  );
}
