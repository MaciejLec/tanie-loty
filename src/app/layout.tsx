import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Nav } from "@/components/Nav";
import { DemoBanner } from "@/components/DemoBanner";
import { dataMode } from "@/lib/providers";

// Stan trybu (demo / live) zależy od .env.local, więc layout jest renderowany dynamicznie.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tanie Loty – wyszukiwarka tanich lotów",
  description: "Porównaj ceny lotów w PLN, ustaw alert cenowy i zapisz ulubione trasy.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1668b8",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pl">
      <body className="min-h-screen">
        <Nav />
        <DemoBanner mode={dataMode()} />
        <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-6 sm:px-6">{children}</main>
        <footer className="mx-auto max-w-6xl px-4 pb-10 text-center text-xs text-slate-500 sm:px-6">
          Ceny są orientacyjne. Sprawdź ostateczną cenę na stronie przewoźnika lub w wyszukiwarce przed zakupem.
        </footer>
      </body>
    </html>
  );
}
