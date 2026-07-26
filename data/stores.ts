import type { Store } from "@/types/store";

export const STORES: Store[] = [
  { id: "hn-cau-giay", name: "Demo Tea Cầu Giấy", province: "Hà Nội", address: "139 Cầu Giấy, Hà Nội", phone: "1900 000 000" },
  { id: "hn-nguyen-trai", name: "Demo Tea Nguyễn Trãi", province: "Hà Nội", address: "220 Nguyễn Trãi, Thanh Xuân, Hà Nội", phone: "1900 000 000" },
  { id: "hn-tay-ho", name: "Demo Tea Tây Hồ", province: "Hà Nội", address: "15 Xuân Diệu, Tây Hồ, Hà Nội", phone: "1900 000 000" },
  { id: "hcm-q1", name: "Demo Tea Quận 1", province: "TP. Hồ Chí Minh", address: "88 Lê Lợi, Quận 1, TP.HCM", phone: "1900 000 000" },
  { id: "hcm-binh-thanh", name: "Demo Tea Bình Thạnh", province: "TP. Hồ Chí Minh", address: "12 Điện Biên Phủ, Bình Thạnh, TP.HCM", phone: "1900 000 000" },
  { id: "hcm-q7", name: "Demo Tea Quận 7", province: "TP. Hồ Chí Minh", address: "56 Nguyễn Thị Thập, Quận 7, TP.HCM", phone: "1900 000 000" },
  { id: "dn-hai-chau", name: "Demo Tea Hải Châu", province: "Đà Nẵng", address: "45 Nguyễn Văn Linh, Hải Châu, Đà Nẵng", phone: "1900 000 000" },
  { id: "dn-son-tra", name: "Demo Tea Sơn Trà", province: "Đà Nẵng", address: "20 Võ Nguyên Giáp, Sơn Trà, Đà Nẵng", phone: "1900 000 000" },
  { id: "ct-ninh-kieu", name: "Demo Tea Ninh Kiều", province: "Cần Thơ", address: "30 Hoà Bình, Ninh Kiều, Cần Thơ", phone: "1900 000 000" },
  { id: "hp-le-chan", name: "Demo Tea Lê Chân", province: "Hải Phòng", address: "10 Tô Hiệu, Lê Chân, Hải Phòng", phone: "1900 000 000" },
];

export function getProvinces(): string[] {
  return Array.from(new Set(STORES.map((s) => s.province))).sort();
}

export function getStoresByProvince(province?: string): Store[] {
  if (!province) return STORES;
  return STORES.filter((s) => s.province === province);
}
