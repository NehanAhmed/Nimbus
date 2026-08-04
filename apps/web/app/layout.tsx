import type { Metadata } from "next";
import { Arvo, McLaren, Montserrat, Outfit, Raleway } from "next/font/google";
import "./globals.css";

const raleway = Raleway({
  subsets: ["latin"],
  variable: "--font-raleway",
});

const mclaren = McLaren({
  subsets: ["latin"],
  variable: "--font-mclaren",
  weight: "400",
});

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
});

const montserrat = Montserrat({
  subsets: ["latin"],
  variable: "--font-montserrat",
});

const arvo = Arvo({
  subsets: ["latin"],
  variable: "--font-arvo",
  weight: ["400", "700"],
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
      <body
        className={`${mclaren.variable} ${raleway.variable} ${outfit.variable} ${montserrat.variable} ${arvo.variable}`}
      >
        {children}
      </body>
    </html>
  );
}
