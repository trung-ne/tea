import { AnimatedSection } from "@/components/shared/AnimatedSection";
import { ParallaxBlock } from "@/components/shared/ParallaxBlock";
import { StaggerContainer } from "@/components/shared/StaggerContainer";
import { StaggerItem } from "@/components/shared/StaggerItem";

const HIGHLIGHTS = [
  { title: "100% nguyên liệu tuyển chọn", description: "Trà, sữa và trái cây được kiểm định trước khi đưa vào chế biến." },
  { title: "Công thức độc quyền", description: "Mỗi món trong menu là công thức riêng, không pha trộn đại trà." },
  { title: "Quy trình pha chế chuẩn hoá", description: "Đồng nhất hương vị tại mọi cửa hàng trên toàn quốc." },
];

/** Storytelling quy trình pha chế — dạng split-section, bổ sung để tăng nhận diện thương hiệu. */
export function ConceptSection() {
  return (
    <section className="bg-brand-cream py-16">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-12 px-6 md:flex-row">
        <AnimatedSection direction="left" className="flex-1">
          <ParallaxBlock className="h-72 rounded-2xl" offset={36}>
            <div className="h-[140%] w-full bg-gradient-to-br from-brand-primary-light to-brand-primary" />
          </ParallaxBlock>
        </AnimatedSection>
        <div className="flex-1">
          <AnimatedSection direction="right">
            <p className="text-xs font-bold tracking-[0.08em] text-brand-primary-dark uppercase">Quy trình</p>
            <h2 className="mt-2 text-2xl font-extrabold text-brand-text md:text-[26px]">
              Từ nguyên liệu đến ly trà hoàn chỉnh
            </h2>
          </AnimatedSection>
          <StaggerContainer className="mt-6 space-y-5">
            {HIGHLIGHTS.map((item) => (
              <StaggerItem key={item.title}>
                <p className="font-bold text-brand-text">{item.title}</p>
                <p className="mt-1 text-sm text-brand-text-muted">{item.description}</p>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </div>
    </section>
  );
}
