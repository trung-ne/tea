import Link from "next/link";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { AwardsStrip } from "@/components/shared/AwardsStrip";
import { StaggerContainer } from "@/components/shared/StaggerContainer";
import { StaggerItem } from "@/components/shared/StaggerItem";

export function StoreGallery() {
  return (
    <section className="bg-brand-cream py-16">
      <div className="mx-auto max-w-7xl px-6">
        <SectionHeader eyebrow="Không gian" title="Hệ thống cửa hàng" />
        <StaggerContainer className="grid grid-cols-3 gap-3 md:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <StaggerItem key={i}>
              <div className="h-24 rounded-lg bg-brand-cream-dark" />
            </StaggerItem>
          ))}
        </StaggerContainer>
        <div className="mt-9">
          <AwardsStrip />
        </div>
        <div className="mt-7 text-center">
          <Link
            href="/he-thong-cua-hang"
            className="inline-block rounded-full border-2 border-brand-primary px-6 py-2.5 text-sm font-bold text-brand-primary"
          >
            Xem hệ thống cửa hàng
          </Link>
        </div>
      </div>
    </section>
  );
}
