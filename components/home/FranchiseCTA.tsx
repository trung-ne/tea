import Link from "next/link";
import { BRAND } from "@/config/brand";
import { AnimatedSection } from "@/components/shared/AnimatedSection";

export function FranchiseCTA() {
  return (
    <section className="mx-auto max-w-7xl px-6 pb-16">
      <AnimatedSection className="flex flex-col items-center justify-between gap-6 rounded-3xl bg-brand-primary p-10 text-white md:flex-row md:p-12">
        <div>
          <h2 className="text-2xl font-extrabold">Cùng hợp tác phát triển với {BRAND.name}</h2>
          <p className="mt-2 text-sm text-white/85">
            Mô hình nhượng quyền linh hoạt, hỗ trợ toàn diện từ setup đến vận hành.
          </p>
        </div>
        <Link
          href="/nhuong-quyen"
          className="whitespace-nowrap rounded-full border-2 border-white px-7 py-3 text-sm font-bold text-white"
        >
          Đăng ký nhượng quyền
        </Link>
      </AnimatedSection>
    </section>
  );
}
