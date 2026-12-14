import type { Metadata, Viewport } from "next";
import { Cinzel, Inter } from "next/font/google";
import type { ReactNode } from "react";
import { NightBackdrop } from "@/components/NightBackdrop";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const cinzel = Cinzel({ subsets: ["latin"], variable: "--font-cinzel" });

const FAVICON_SVG =
  "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'>" +
  "<rect width='64' height='64' rx='14' fill='#0b0e14'/>" +
  "<path d='M19 13h26l-2 31H21z' fill='#e9ecf3'/>" +
  "<path d='M20.3 34h23.4l-.5 8H20.8z' fill='#e5484d'/>" +
  "<rect x='8' y='43' width='48' height='7' rx='3.5' fill='#e9ecf3'/>" +
  "</svg>";

export const metadata: Metadata = {
  title: "Mafia Night",
  description: "Secret roles on every phone. The party game of Mafia, without the paper chits.",
  icons: { icon: `data:image/svg+xml,${encodeURIComponent(FAVICON_SVG)}` },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0b0e14",
  colorScheme: "dark",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${cinzel.variable} antialiased`}>
      <body className="min-h-dvh font-sans">
        <NightBackdrop />
        {children}
      </body>
    </html>
  );
}
