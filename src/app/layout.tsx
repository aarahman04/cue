import type { Metadata, Viewport } from "next";
import { Libre_Franklin } from "next/font/google";
import "./globals.css";

const franklin = Libre_Franklin({ variable: "--font-franklin", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Cue: YouTube release kits for songs and short films",
  description:
    "Describe a song or short film and get editable YouTube titles, a description and hashtags.",
};

export const viewport: Viewport = { themeColor: "#fcb315" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={franklin.variable}>
      <body className="bg-white font-sans text-base leading-normal text-ink antialiased">
        {children}
      </body>
    </html>
  );
}
