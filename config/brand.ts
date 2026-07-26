export const BRAND = {
  name: "Demo Tea",
  tagline: "Anytime is Teatime",
  hotline: "1900 000 000",
  hotlineHref: "tel:1900000000",
  email: "hello@demotea.vn",
  address: "Tầng 8, Toà nhà ABC, 139 Cầu Giấy, Hà Nội",
  workingHours: "8:30 - 18:00, Thứ 2 - Thứ 7",
  website: "www.demotea.vn",
  social: {
    facebook: "#",
    youtube: "#",
    tiktok: "#",
    instagram: "#",
    zalo: "#",
  },
  logo: {
    mark: "DT",
  },
  stats: {
    storesCount: 60,
    provincesCount: 63,
    foundedYear: 2019,
  },
} as const;

export type Brand = typeof BRAND;
