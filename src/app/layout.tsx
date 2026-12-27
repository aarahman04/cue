import type { Metadata, Viewport } from "next";
import { Archivo, Courier_Prime, Shantell_Sans } from "next/font/google";
import "./globals.css";

const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"], axes: ["wdth"] });
const shantell = Shantell_Sans({ variable: "--font-shantell", subsets: ["latin"] });
const courier = Courier_Prime({ variable: "--font-courier", subsets: ["latin"], weight: "400" });

export const metadata: Metadata = {
  title: "Cue: YouTube release kits for songs and short films",
  description:
    "Describe a song or short film and get editable YouTube titles, a description and hashtags.",
};

export const viewport: Viewport = { themeColor: "#a7d4e4" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${archivo.variable} ${shantell.variable} ${courier.variable}`}>
      <body className="bg-white font-sans text-base leading-normal text-ink antialiased">
        {children}
      </body>
    </html>
  );
}
