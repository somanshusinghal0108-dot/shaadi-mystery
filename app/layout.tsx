import type { Metadata, Viewport } from "next";
import { Poppins, Rozha_One } from "next/font/google";
import "./globals.css";

const display = Rozha_One({ weight: "400", subsets: ["latin"], variable: "--font-display" });
const body = Poppins({ weight: ["400", "500", "600", "700"], subsets: ["latin"], variable: "--font-body" });

export const metadata: Metadata = {
  title: "The Shaadi Mystery: an AI Detective Game",
  description: "Someone stole something at the big Indian wedding. Question AI guests, catch the thief's lie, and make your accusation.",
  openGraph: { title: "The Shaadi Mystery", description: "Can you catch the thief at the big Indian wedding?", type: "website" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, maximumScale: 1, viewportFit: "cover", themeColor: "#1c0620" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body className="font-body antialiased">{children}</body>
    </html>
  );
}
