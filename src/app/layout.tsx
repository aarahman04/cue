import type { Metadata, Viewport } from "next";
import { Alegreya_Sans, Rakkas, Sansita, Sansita_Swashed, Special_Gothic } from "next/font/google";
import "./globals.css";

// Songs: swashed titles, their italic for writing, and a pen-drawn sans to read.
const swashed = Sansita_Swashed({ variable: "--font-swashed", subsets: ["latin"] });
const italic = Sansita({ variable: "--font-italic", subsets: ["latin"], weight: "400", style: "italic" });
const alegreya = Alegreya_Sans({ variable: "--font-alegreya", subsets: ["latin"], weight: ["500", "700"] });
// Films: lettering drawn from 1950s movie posters, and a poster gothic to read.
const rakkas = Rakkas({ variable: "--font-rakkas", subsets: ["latin"], weight: "400" });
const gothic = Special_Gothic({ variable: "--font-gothic", subsets: ["latin"], axes: ["wdth"], adjustFontFallback: false });

export const metadata: Metadata = {
  title: "Cue: YouTube release kits for songs and short films",
  description:
    "Describe a song or short film and get five YouTube titles, each with its own description and hashtags.",
};

export const viewport: Viewport = { themeColor: "#a7d4e4" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={[swashed, italic, alegreya, rakkas, gothic].map((font) => font.variable).join(" ")}>
      <body className="text-base leading-normal text-ink antialiased">
        {children}
      </body>
    </html>
  );
}
