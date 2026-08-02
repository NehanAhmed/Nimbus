import type { Metadata } from "next";
import { Arvo, DM_Serif_Display, Instrument_Sans } from "next/font/google";
import "./globals.css";

const dmSerif = DM_Serif_Display({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-dm-serif",
  display: "swap",
});

const instrument = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-instrument",
  display: "swap",
});

const arvo = Arvo({
  subsets: ["latin"],
  variable: "--font-arvo",
  weight: '400'
})

export const metadata: Metadata = {
  title: "Nimbus",
  description: "Realtime kanban issue tracker for teams that move fast.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${dmSerif.variable} ${instrument.variable} ${arvo.variable}`}>
        {children}
      </body>
    </html>
  );
}
