import type { Metadata } from "next";
import { BRAND } from "@/config/brand";
import { BRAND_TIMELINE, CORE_VALUES, TEAM_MEMBERS, PRESS_MENTIONS } from "@/data/about";
import { PageHero } from "@/components/shared/PageHero";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { AnimatedSection } from "@/components/shared/AnimatedSection";
import { StaggerContainer } from "@/components/shared/StaggerContainer";
import { StaggerItem } from "@/components/shared/StaggerItem";
import { TeamCard } from "@/components/shared/TeamCard";
import { PressCard } from "@/components/shared/PressCard";

export const metadata: Metadata = {
  title: `Về chúng tôi — ${BRAND.name}`,
};

export default function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow="Câu chuyện thương hiệu"
        title={`${BRAND.name} — trà sữa chính hãng`}
        breadcrumb={[{ label: "Trang chủ", href: "/" }, { label: "Về chúng tôi" }]}
      />

      <div className="mx-auto flex max-w-7xl flex-col items-center gap-12 px-6 py-14 md:flex-row">
        <AnimatedSection direction="left" className="flex-1">
          <div className="h-64 rounded-2xl bg-brand-cream-dark" />
        </AnimatedSection>
        <AnimatedSection direction="right" delay={0.15} className="flex-1 text-sm leading-relaxed text-brand-text-muted">
          <p>
            {BRAND.name} được thành lập với sứ mệnh mang đến thức uống trà sữa công thức độc
            quyền, phát triển bền vững cùng hệ thống đối tác nhượng quyền trên toàn quốc.
          </p>
          <p className="mt-4">
            Tầm nhìn đến 2030: hiện diện tại {BRAND.stats.provincesCount} tỉnh thành với hơn 100
            cửa hàng, trở thành thương hiệu trà sữa được yêu thích hàng đầu Việt Nam.
          </p>
        </AnimatedSection>
      </div>

      <div className="bg-brand-cream px-6 py-14">
        <div className="mx-auto max-w-7xl">
          <SectionHeader eyebrow="Hành trình" title="Lịch sử phát triển" />
          <StaggerContainer className="grid grid-cols-2 gap-6 sm:grid-cols-5">
            {BRAND_TIMELINE.map((item) => (
              <StaggerItem key={item.year} className="text-center">
                <div className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-full bg-brand-primary text-xs font-extrabold text-white">
                  •
                </div>
                <p className="font-bold text-brand-text">{item.year}</p>
                <p className="mt-1 text-xs text-brand-text-muted">{item.description}</p>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-6 py-14">
        <SectionHeader eyebrow="Giá trị cốt lõi" title="Sứ mệnh & phong cách thương hiệu" />
        <StaggerContainer className="grid gap-6 md:grid-cols-3">
          {CORE_VALUES.map((value) => (
            <StaggerItem key={value.title} className="rounded-2xl bg-brand-cream p-6">
              <h3 className="font-bold text-brand-primary-dark">{value.title}</h3>
              <p className="mt-2 text-[13px] leading-relaxed text-brand-text-muted">{value.description}</p>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </div>

      <div className="bg-brand-cream px-6 py-14">
        <div className="mx-auto max-w-7xl">
          <SectionHeader eyebrow="Đội ngũ" title="Những người dẫn dắt Demo Tea" />
          <StaggerContainer className="grid grid-cols-2 gap-5 md:grid-cols-4">
            {TEAM_MEMBERS.map((member) => (
              <StaggerItem key={member.name}>
                <TeamCard name={member.name} role={member.role} />
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-6 py-14">
        <SectionHeader eyebrow="Báo chí nhắc đến" title="Demo Tea trên truyền thông" />
        <StaggerContainer className="grid gap-4 md:grid-cols-3">
          {PRESS_MENTIONS.map((press) => (
            <StaggerItem key={press.title}>
              <PressCard outlet={press.outlet} title={press.title} />
            </StaggerItem>
          ))}
        </StaggerContainer>
      </div>
    </>
  );
}
