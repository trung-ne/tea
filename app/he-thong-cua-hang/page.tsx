import type { Metadata } from "next";
import Link from "next/link";
import { BRAND } from "@/config/brand";
import { STORES, getProvinces, getStoresByProvince } from "@/data/stores";
import { PageHero } from "@/components/shared/PageHero";
import { StoreCard } from "@/components/shared/StoreCard";
import { ProvinceFilter } from "@/components/stores/ProvinceFilter";

export const metadata: Metadata = {
  title: `Hệ thống cửa hàng — ${BRAND.name}`,
};

export default async function StoreLocatorPage({
  searchParams,
}: {
  searchParams: Promise<{ "tinh-thanh"?: string }>;
}) {
  const { "tinh-thanh": province } = await searchParams;
  const stores = getStoresByProvince(province);
  const provinces = getProvinces();

  return (
    <>
      <PageHero
        eyebrow="Hệ thống"
        title="Hệ thống cửa hàng"
        breadcrumb={[{ label: "Trang chủ", href: "/" }, { label: "Hệ thống cửa hàng" }]}
      />
      <div className="mx-auto max-w-7xl px-6 py-10">
        <div className="mb-9 flex flex-col items-center justify-between gap-6 rounded-3xl bg-brand-primary p-8 text-white md:flex-row">
          <div>
            <h2 className="text-xl font-extrabold">Tham gia hợp tác cùng {BRAND.name}</h2>
            <p className="mt-1 text-sm text-white/85">Mở rộng thương hiệu trên toàn quốc cùng chúng tôi.</p>
          </div>
          <Link href="/nhuong-quyen" className="whitespace-nowrap rounded-full border-2 border-white px-6 py-2.5 text-sm font-bold text-white">
            Đăng ký nhượng quyền
          </Link>
        </div>

        <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <ProvinceFilter provinces={provinces} currentProvince={province} />
          <p className="text-sm font-bold text-brand-primary">{STORES.length} cửa hàng</p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3">
          {stores.map((store) => (
            <StoreCard key={store.id} store={store} />
          ))}
        </div>
      </div>
    </>
  );
}
