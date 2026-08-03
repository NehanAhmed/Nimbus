import type { Metadata } from "next";
import { Arvo, Montserrat } from "next/font/google";
import "./globals.css";

const montserrat = Montserrat({
  subsets: ["latin"],
  variable: "--font-montserrat",
  display: "swap",
});

const arvo = Arvo({
  subsets: ["latin"],
  variable: "--font-arvo",
  weight: ["400", "700"],
  display: "swap",
});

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
      <body className={`${montserrat.variable} ${arvo.variable}`}>
        {children}
      </body>
    </html>
  );
}
