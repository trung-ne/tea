"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, Phone } from "lucide-react";
import { BRAND } from "@/config/brand";
import { PRODUCT_CATEGORIES } from "@/data/products";
import { NEWS_CATEGORIES } from "@/data/news";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

const NAV_LINKS = [
  { label: "Trang chủ", href: "/" },
  { label: "Về chúng tôi", href: "/ve-chung-toi" },
  { label: "Hệ thống cửa hàng", href: "/he-thong-cua-hang" },
  { label: "Nhượng quyền", href: "/nhuong-quyen" },
  { label: "Liên hệ", href: "/lien-he" },
];

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-brand-border bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-4 py-3 md:px-6">
        <Link href="/" className="flex items-center gap-2 text-lg font-extrabold text-brand-primary">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-primary text-sm font-extrabold text-white">
            {BRAND.logo.mark}
          </span>
          {BRAND.name}
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-semibold lg:flex">
          <Link href="/" className="hover:text-brand-primary">
            Trang chủ
          </Link>
          <Link href="/ve-chung-toi" className="hover:text-brand-primary">
            Về chúng tôi
          </Link>
          <div className="group relative py-2">
            <span className="cursor-default hover:text-brand-primary">Sản phẩm ▾</span>
            <div className="invisible absolute left-0 top-full min-w-[220px] rounded-xl border border-brand-border bg-white p-2 opacity-0 shadow-lg transition-opacity group-hover:visible group-hover:opacity-100">
              {PRODUCT_CATEGORIES.map((cat) => (
                <Link
                  key={cat.slug}
                  href={`/san-pham/danh-muc/${cat.slug}`}
                  className="block rounded-lg px-3 py-2 text-[13px] font-medium hover:bg-brand-cream"
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          </div>
          <div className="group relative py-2">
            <span className="cursor-default hover:text-brand-primary">Tin tức ▾</span>
            <div className="invisible absolute left-0 top-full min-w-[220px] rounded-xl border border-brand-border bg-white p-2 opacity-0 shadow-lg transition-opacity group-hover:visible group-hover:opacity-100">
              {NEWS_CATEGORIES.map((cat) => (
                <Link
                  key={cat.slug}
                  href={`/tin-tuc?danh-muc=${cat.slug}`}
                  className="block rounded-lg px-3 py-2 text-[13px] font-medium hover:bg-brand-cream"
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          </div>
          <Link href="/he-thong-cua-hang" className="hover:text-brand-primary">
            Hệ thống cửa hàng
          </Link>
          <Link href="/nhuong-quyen" className="hover:text-brand-primary">
            Nhượng quyền
          </Link>
          <Link href="/lien-he" className="hover:text-brand-primary">
            Liên hệ
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <a
            href={BRAND.hotlineHref}
            className="hidden items-center gap-2 rounded-full bg-brand-primary px-4 py-2 text-sm font-bold text-white sm:flex"
          >
            <Phone className="h-4 w-4" /> {BRAND.hotline}
          </a>

          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="lg:hidden" aria-label="Mở menu">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[280px]">
              <SheetHeader>
                <SheetTitle>{BRAND.name}</SheetTitle>
              </SheetHeader>
              <nav className="flex flex-col gap-1 px-4">
                {NAV_LINKS.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg px-3 py-2.5 text-sm font-semibold hover:bg-brand-cream"
                  >
                    {link.label}
                  </Link>
                ))}
                <p className="mt-3 px-3 text-xs font-bold text-brand-text-muted uppercase">Sản phẩm</p>
                {PRODUCT_CATEGORIES.map((cat) => (
                  <Link
                    key={cat.slug}
                    href={`/san-pham/danh-muc/${cat.slug}`}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg px-3 py-2 text-[13px] font-medium hover:bg-brand-cream"
                  >
                    {cat.name}
                  </Link>
                ))}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
