import { BRAND } from "@/config/brand";

export function AwardsStrip() {
  const items = [
    { num: `${BRAND.stats.storesCount}+`, label: "Cửa hàng toàn quốc" },
    { num: `${BRAND.stats.provincesCount}`, label: "Tỉnh thành" },
    { num: `${BRAND.stats.foundedYear}`, label: "Năm thành lập" },
  ];
  return (
    <div className="flex flex-wrap justify-center gap-10 text-center sm:gap-16">
      {items.map((item) => (
        <div key={item.label}>
          <p className="text-3xl font-extrabold text-brand-primary">{item.num}</p>
          <p className="text-[13px] text-brand-text-muted">{item.label}</p>
        </div>
      ))}
    </div>
  );
}
