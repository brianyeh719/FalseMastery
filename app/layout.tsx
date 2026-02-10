import type { Metadata } from "next";
import { Inter, Outfit, Fira_Code } from "next/font/google"; // Import fonts
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit" });
const firaCode = Fira_Code({ subsets: ["latin"], variable: "--font-fira-code" });

export const metadata: Metadata = {
  title: "假性精熟研究平台",
  description: "AI 輔助學習下的假性精熟實證研究系統",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-TW" className={`${inter.variable} ${outfit.variable} ${firaCode.variable}`} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
