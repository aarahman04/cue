import type { Metadata, Viewport } from "next";
import { Courier_Prime, Gabarito, League_Gothic, Sansita_Swashed, Shantell_Sans } from "next/font/google";
import "./globals.css";

const gabarito = Gabarito({ variable: "--font-gabarito", subsets: ["latin"] });
const sansita = Sansita_Swashed({ variable: "--font-sansita", subsets: ["latin"] });
const league = League_Gothic({ variable: "--font-league", subsets: ["latin"] });
const courier = Courier_Prime({ variable: "--font-courier", subsets: ["latin"], weight: "400" });
const shantell = Shantell_Sans({ variable: "--font-shantell", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Cue: YouTube release kits for songs and short films",
  description:
    "Describe a song or short film and get editable YouTube titles, a description and hashtags.",
};

export const viewport: Viewport = { themeColor: "#a7d4e4" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={[gabarito, sansita, league, shantell, courier].map((font) => font.variable).join(" ")}>
      <body className="font-sans text-base leading-normal text-ink antialiased">
        {children}
      </body>
    </html>
  );
}
