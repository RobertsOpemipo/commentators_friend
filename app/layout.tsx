import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import "./globals.css";

// One family, two voices: condensed widths for the score bug and numbers, normal width for reading.
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
});

export const metadata: Metadata = {
  title: "Spotter — an AI co-pilot for sports commentators",
  description: "Checked facts at the right second for football, basketball and UFC commentators.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${archivo.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
