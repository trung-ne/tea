import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { BRAND } from "@/config/brand";
import { SmoothScrollProvider } from "@/components/providers/SmoothScrollProvider";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { FloatingContactButtons } from "@/components/layout/FloatingContactButtons";
import { ContactModalsProvider, ContactModals } from "@/components/shared/contact-modals/ContactModals";

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: `${BRAND.name} — ${BRAND.tagline}`,
  description: `${BRAND.name} — thương hiệu trà sữa nhượng quyền, ${BRAND.stats.storesCount}+ cửa hàng trên toàn quốc.`,
  openGraph: {
    title: `${BRAND.name} — ${BRAND.tagline}`,
    siteName: BRAND.name,
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <SmoothScrollProvider>
          <ContactModalsProvider>
            <Header />
            <main className="flex-1">{children}</main>
            <Footer />
            <FloatingContactButtons />
            <ContactModals />
          </ContactModalsProvider>
        </SmoothScrollProvider>
      </body>
    </html>
  );
}
