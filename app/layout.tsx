import type { Metadata, Viewport } from "next";
import { Familjen_Grotesk } from "next/font/google";
import "./globals.css";

// next/font downloads the font at build time, so the browser never contacts Google.
const familjen = Familjen_Grotesk({ variable: "--font-familjen", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "OpenTrace",
  description:
    "Produkt scannen und die Lieferkette sehen: Karte, CO₂-Schätzung des Transports und Transparenz-Score.",
};

export const viewport: Viewport = { viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="de" className={`${familjen.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
