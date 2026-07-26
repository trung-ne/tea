"use client";

import { useRouter } from "next/navigation";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function ProvinceFilter({ provinces, currentProvince }: { provinces: string[]; currentProvince?: string }) {
  const router = useRouter();

  return (
    <Select
      value={currentProvince ?? "all"}
      onValueChange={(value) => {
        router.push(value === "all" ? "/he-thong-cua-hang" : `/he-thong-cua-hang?tinh-thanh=${encodeURIComponent(value)}`);
      }}
    >
      <SelectTrigger className="w-[240px]">
        <SelectValue placeholder="Chọn tỉnh thành" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">Tất cả tỉnh thành</SelectItem>
        {provinces.map((province) => (
          <SelectItem key={province} value={province}>
            {province}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
