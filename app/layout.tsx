import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import NotificationListener from "./NotificationListener"; // <-- 1. IMPORT ADDED

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "KOKO - Live Feed",
  description: "The unique live social feed.",
};

export const viewport: Viewport = {
  themeColor: "#0F172A",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1, 
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} bg-black text-white antialiased`}>
        <NotificationListener /> {/* <-- 2. COMPONENT ADDED HERE */}
        {children}
      </body>
    </html>
  );
}