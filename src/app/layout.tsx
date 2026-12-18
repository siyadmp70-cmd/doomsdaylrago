import type { Metadata, Viewport } from "next";
import { Orbitron, Bebas_Neue, Michroma, Manrope } from "next/font/google";
import "./globals.css";

/* The DOOMSDAY wordmark: extended, squared, cut-corner (slanted in CSS). */
const logo = Orbitron({
  variable: "--f-logo",
  subsets: ["latin"],
  weight: ["700", "900"],
});

/* Trailer title cards ("DECEMBER 18", "12.18.26 IS DOOMSDAY"). */
const display = Bebas_Neue({
  variable: "--f-display",
  subsets: ["latin"],
  weight: "400",
});

const tech = Michroma({
  variable: "--f-tech",
  subsets: ["latin"],
  weight: "400",
});

const body = Manrope({
  variable: "--f-body",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Doomsday — Now in Theaters | Fan concept by buildwith.gautam",
  description:
    "A fan-made cinematic experience for Avengers: Doomsday. Designed and built by @buildwith.gautam. Not affiliated with Marvel Studios.",
};

export const viewport: Viewport = {
  themeColor: "#050806",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${logo.variable} ${display.variable} ${tech.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
