import type { Metadata } from "next";
import { BRAND } from "@/config/brand";
import { PageHero } from "@/components/shared/PageHero";
import { AnimatedSection } from "@/components/shared/AnimatedSection";
import { ContactPageForm } from "@/components/contact/ContactPageForm";

export const metadata: Metadata = {
  title: `Liên hệ — ${BRAND.name}`,
};

export default function ContactPage() {
  const rows = [
    { label: "Địa chỉ", value: BRAND.address },
    { label: "Hotline", value: BRAND.hotline },
    { label: "Email", value: BRAND.email },
    { label: "Giờ làm việc", value: BRAND.workingHours },
    { label: "Website", value: BRAND.website },
  ];

  return (
    <>
      <PageHero
        eyebrow="Liên hệ"
        title="Liên hệ với chúng tôi"
        breadcrumb={[{ label: "Trang chủ", href: "/" }, { label: "Liên hệ" }]}
      />
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-14 md:grid-cols-2">
        <AnimatedSection direction="left" className="space-y-4 rounded-3xl bg-brand-cream p-8">
          {rows.map((row) => (
            <div key={row.label} className="flex gap-3 text-sm">
              <span className="min-w-[110px] font-bold text-brand-primary">{row.label}</span>
              <span className="text-brand-text-muted">{row.value}</span>
            </div>
          ))}
        </AnimatedSection>
        <AnimatedSection direction="right" delay={0.1} className="rounded-3xl border border-brand-border p-8">
          <ContactPageForm />
        </AnimatedSection>
      </div>
    </>
  );
}
