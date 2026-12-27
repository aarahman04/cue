import type { Metadata, Viewport } from "next";
import { Instrument_Sans } from "next/font/google";
import "./globals.css";

const instrument = Instrument_Sans({
  variable: "--font-instrument",
  subsets: ["latin"],
  axes: ["wdth"],
});

export const metadata: Metadata = {
  title: "Cue: YouTube release kits for songs and short films",
  description:
    "Describe a song or short film and get editable YouTube titles, a description and hashtags.",
};

export const viewport: Viewport = { themeColor: "#1b1e24" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={instrument.variable}>
      <body className="bg-ink font-sans text-base leading-normal text-paper antialiased">
        {children}
      </body>
    </html>
  );
}
