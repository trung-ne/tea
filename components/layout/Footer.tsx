import Link from "next/link";
import { BRAND } from "@/config/brand";
import { PRODUCT_CATEGORIES } from "@/data/products";

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="mt-20 bg-brand-primary-dark text-brand-cream-dark">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-6 py-12 md:grid-cols-4">
        <div>
          <h4 className="mb-4 text-sm font-bold tracking-wide text-brand-gold uppercase">{BRAND.name}</h4>
          <p className="text-[13px] leading-7 text-white/80">{BRAND.address}</p>
          <p className="text-[13px] leading-7 text-white/80">Hotline: {BRAND.hotline}</p>
          <p className="text-[13px] leading-7 text-white/80">Email: {BRAND.email}</p>
          <p className="text-[13px] leading-7 text-white/80">Giờ làm việc: {BRAND.workingHours}</p>
        </div>
        <div>
          <h4 className="mb-4 text-sm font-bold tracking-wide text-brand-gold uppercase">Liên kết nhanh</h4>
          <ul className="space-y-2 text-[13px] text-white/80">
            <li><Link href="/ve-chung-toi" className="hover:text-white">Về chúng tôi</Link></li>
            <li><Link href="/he-thong-cua-hang" className="hover:text-white">Hệ thống cửa hàng</Link></li>
            <li><Link href="/nhuong-quyen" className="hover:text-white">Nhượng quyền</Link></li>
            <li><Link href="/tin-tuc" className="hover:text-white">Tin tức</Link></li>
            <li><Link href="/lien-he" className="hover:text-white">Liên hệ</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-4 text-sm font-bold tracking-wide text-brand-gold uppercase">Sản phẩm</h4>
          <ul className="space-y-2 text-[13px] text-white/80">
            {PRODUCT_CATEGORIES.slice(0, 5).map((cat) => (
              <li key={cat.slug}>
                <Link href={`/san-pham/danh-muc/${cat.slug}`} className="hover:text-white">
                  {cat.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="mb-4 text-sm font-bold tracking-wide text-brand-gold uppercase">Kết nối</h4>
          <div className="flex gap-2.5">
            {["FB", "YT", "IG", "TT", "Za"].map((s) => (
              <span key={s} className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-[11px] font-bold">
                {s}
              </span>
            ))}
          </div>
          <p className="mt-4 text-sm italic text-white/70">&ldquo;{BRAND.tagline}&rdquo;</p>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-white/60">
        © {BRAND.stats.foundedYear}–{currentYear} {BRAND.name}. All rights reserved.
      </div>
    </footer>
  );
}
