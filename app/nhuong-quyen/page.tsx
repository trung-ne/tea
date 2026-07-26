import type { Metadata } from "next";
import { BRAND } from "@/config/brand";
import { FRANCHISE_MODELS, FRANCHISE_STEPS, FRANCHISE_ADVANTAGES } from "@/data/franchise";
import { PageHero } from "@/components/shared/PageHero";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { StaggerContainer } from "@/components/shared/StaggerContainer";
import { StaggerItem } from "@/components/shared/StaggerItem";
import { FranchiseRegisterForm } from "@/components/franchise/FranchiseRegisterForm";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: `Nhượng quyền — ${BRAND.name}`,
};

export default function FranchisePage() {
  return (
    <>
      <PageHero
        eyebrow="Nhượng quyền"
        title="Hợp tác cùng phát triển"
        breadcrumb={[{ label: "Trang chủ", href: "/" }, { label: "Nhượng quyền" }]}
      />

      <div className="mx-auto max-w-7xl px-6 py-14">
        <SectionHeader eyebrow="Nhượng quyền" title="Hai mô hình đầu tư linh hoạt" />
        <div className="grid gap-6 md:grid-cols-2">
          {FRANCHISE_MODELS.map((model) => (
            <div
              key={model.key}
              className={cn(
                "rounded-3xl border-2 p-8",
                model.featured ? "border-brand-primary bg-brand-cream" : "border-brand-border",
              )}
            >
              <h3 className="text-lg font-bold text-brand-primary">{model.title}</h3>
              <p className="mt-1 text-[13px] text-brand-text-muted">{model.area}</p>
              <ul className="mt-4 space-y-2 text-[13px] leading-relaxed text-brand-text">
                {model.highlights.map((h) => (
                  <li key={h}>• {h}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-brand-cream px-6 py-14">
        <div className="mx-auto max-w-7xl">
          <SectionHeader eyebrow={`Vì sao chọn ${BRAND.name}`} title="Lợi thế thương hiệu" />
          <StaggerContainer className="grid grid-cols-2 gap-6 md:grid-cols-4">
            {FRANCHISE_ADVANTAGES.map((adv, i) => (
              <StaggerItem key={adv.title} className="text-center">
                <div className="mx-auto mb-3.5 flex h-14 w-14 items-center justify-center rounded-full bg-brand-cream-dark text-lg font-extrabold text-brand-primary">
                  {i + 1}
                </div>
                <p className="text-sm font-bold text-brand-text">{adv.title}</p>
                <p className="mt-1 text-xs text-brand-text-muted">{adv.description}</p>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-6 py-14">
        <SectionHeader eyebrow="Quy trình" title="8 bước hợp tác" />
        <StaggerContainer className="grid grid-cols-2 gap-6 sm:grid-cols-4 md:grid-cols-8">
          {FRANCHISE_STEPS.map((step) => (
            <StaggerItem key={step.order} className="text-center">
              <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-brand-primary text-sm font-extrabold text-white">
                {step.order}
              </div>
              <p className="text-[11px] text-brand-text-muted">{step.title}</p>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </div>

      <div className="mx-auto max-w-7xl px-6 pb-16">
        <FranchiseRegisterForm />
      </div>
    </>
  );
}
