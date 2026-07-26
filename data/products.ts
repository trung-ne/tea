import type { Product, ProductCategory } from "@/types/product";

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  { slug: "san-pham-noi-bat", name: "Sản Phẩm Nổi Bật", order: 0 },
  { slug: "tra-sua-dam-vi", name: "Trà Sữa Đậm Vị", order: 1 },
  { slug: "tra-sua-healthy", name: "Trà Sữa Healthy", order: 2 },
  { slug: "tra-kem-cheese", name: "Trà Kem Cheese", order: 3 },
  { slug: "tra-trai-cay", name: "Trà Trái Cây", order: 4 },
  { slug: "ca-phe", name: "Cà Phê", order: 5 },
  { slug: "tra-nguyen-chat", name: "Trà Nguyên Chất", order: 6 },
  { slug: "topping", name: "Topping", order: 7 },
];

export const PRODUCTS: Product[] = [
  // Trà Sữa Đậm Vị
  { slug: "tra-sua-nuong", name: "Trà sữa nướng", categorySlug: "tra-sua-dam-vi", price: 36000, shortDescription: "Sự kết hợp của đường caramel béo ngậy cùng hồng trà thơm dịu.", featured: true },
  { slug: "tra-sua-thai-xanh", name: "Trà sữa Thái xanh", categorySlug: "tra-sua-dam-vi", price: 35000, shortDescription: "Vị trà Thái đậm đà hoà cùng sữa béo mịn." },
  { slug: "tra-sua-khoai-mon", name: "Trà sữa khoai môn", categorySlug: "tra-sua-dam-vi", price: 37000, shortDescription: "Khoai môn nghiền nhuyễn, thơm béo tự nhiên." },
  { slug: "hong-tra-sua", name: "Hồng trà sữa", categorySlug: "tra-sua-dam-vi", price: 32000, shortDescription: "Hồng trà truyền thống pha cùng sữa tươi.", featured: true },

  // Trà Sữa Healthy
  { slug: "tra-sua-yen-mach", name: "Trà sữa yến mạch", categorySlug: "tra-sua-healthy", price: 39000, shortDescription: "Sữa yến mạch thanh nhẹ, ít béo, phù hợp ăn kiêng." },
  { slug: "tra-sua-hat-oc-cho", name: "Trà sữa hạt óc chó", categorySlug: "tra-sua-healthy", price: 42000, shortDescription: "Bổ sung dưỡng chất từ hạt óc chó rang thơm." },
  { slug: "sua-tuoi-tran-chau-it-ngot", name: "Sữa tươi trân châu đường đen ít ngọt", categorySlug: "tra-sua-healthy", price: 37000, shortDescription: "Vị ngọt được điều chỉnh nhẹ, phù hợp gu healthy." },
  { slug: "tra-sua-matcha-healthy", name: "Trà sữa matcha healthy", categorySlug: "tra-sua-healthy", price: 40000, shortDescription: "Matcha Nhật nguyên chất, giảm đường." },

  // Trà Kem Cheese
  { slug: "tra-xanh-kem-cheese", name: "Trà xanh kem cheese", categorySlug: "tra-kem-cheese", price: 39000, shortDescription: "Lớp kem cheese béo mặn phủ trên trà xanh mát lạnh." },
  { slug: "hong-tra-kem-cheese", name: "Hồng trà kem cheese", categorySlug: "tra-kem-cheese", price: 39000, shortDescription: "Hồng trà đậm vị kết hợp kem cheese béo ngậy." },
  { slug: "tra-olong-kem-cheese", name: "Trà Ô Long kem cheese", categorySlug: "tra-kem-cheese", price: 41000, shortDescription: "Ô Long thanh mát, hài hoà cùng lớp kem cheese.", featured: true },
  { slug: "dau-kem-cheese", name: "Dâu kem cheese", categorySlug: "tra-kem-cheese", price: 43000, shortDescription: "Dâu tươi xay cùng lớp kem cheese béo mịn." },

  // Trà Trái Cây
  { slug: "tra-vai", name: "Trà vải", categorySlug: "tra-trai-cay", price: 35000, shortDescription: "Vải thiều ngọt thanh hoà cùng trà ướp hương hoa." },
  { slug: "tra-chanh-sa", name: "Trà chanh sả", categorySlug: "tra-trai-cay", price: 32000, shortDescription: "Chanh sả tươi, vị chua thanh sảng khoái." },
  { slug: "tra-dao-cam-sa", name: "Trà đào cam sả", categorySlug: "tra-trai-cay", price: 36000, shortDescription: "Đào ngâm, cam tươi và sả — signature giải nhiệt.", featured: true },
  { slug: "tra-dua-nhiet-doi", name: "Trà dứa nhiệt đới", categorySlug: "tra-trai-cay", price: 34000, shortDescription: "Dứa tươi cùng trái cây nhiệt đới, vị chua ngọt." },

  // Cà Phê
  { slug: "ca-phe-muoi", name: "Cà phê muối", categorySlug: "ca-phe", price: 35000, shortDescription: "Cà phê đậm đà phủ lớp kem muối béo nhẹ." },
  { slug: "bac-xiu", name: "Bạc xỉu", categorySlug: "ca-phe", price: 33000, shortDescription: "Sữa nhiều hơn cà phê, vị ngọt dịu dễ uống." },
  { slug: "ca-phe-sua-da", name: "Cà phê sữa đá", categorySlug: "ca-phe", price: 30000, shortDescription: "Cà phê rang xay truyền thống, đậm vị." },
  { slug: "cold-brew-cam", name: "Cold brew cam", categorySlug: "ca-phe", price: 39000, shortDescription: "Cold brew ủ lạnh 12 giờ kết hợp cam tươi." },

  // Trà Nguyên Chất
  { slug: "tra-olong", name: "Trà Ô Long", categorySlug: "tra-nguyen-chat", price: 28000, shortDescription: "Ô Long nguyên chất, hương thơm thanh khiết." },
  { slug: "tra-long-tinh", name: "Trà Long Tỉnh", categorySlug: "tra-nguyen-chat", price: 28000, shortDescription: "Trà xanh Long Tỉnh, vị chát nhẹ hậu ngọt." },
  { slug: "hong-tra", name: "Hồng trà", categorySlug: "tra-nguyen-chat", price: 25000, shortDescription: "Hồng trà truyền thống, đậm hương." },
  { slug: "tra-lai", name: "Trà lài", categorySlug: "tra-nguyen-chat", price: 25000, shortDescription: "Trà xanh ướp hương hoa lài tự nhiên." },

  // Topping
  { slug: "tran-chau-den", name: "Trân châu đen", categorySlug: "topping", price: 8000, shortDescription: "Trân châu đường đen dai mềm." },
  { slug: "tran-chau-trang", name: "Trân châu trắng", categorySlug: "topping", price: 8000, shortDescription: "Trân châu trắng dai giòn." },
  { slug: "pudding-trung", name: "Pudding trứng", categorySlug: "topping", price: 10000, shortDescription: "Pudding mềm mịn vị trứng sữa." },
  { slug: "kem-cheese-topping", name: "Kem cheese", categorySlug: "topping", price: 12000, shortDescription: "Lớp kem cheese béo mặn thêm vào bất kỳ món nào." },
];

export function getFeaturedProducts(): Product[] {
  return PRODUCTS.filter((p) => p.featured);
}

export function getProductsByCategory(categorySlug: string): Product[] {
  if (categorySlug === "san-pham-noi-bat") return getFeaturedProducts();
  return PRODUCTS.filter((p) => p.categorySlug === categorySlug);
}

export function getProductBySlug(slug: string): Product | undefined {
  return PRODUCTS.find((p) => p.slug === slug);
}

export function getRelatedProducts(product: Product, limit = 4): Product[] {
  return PRODUCTS.filter((p) => p.categorySlug === product.categorySlug && p.slug !== product.slug).slice(0, limit);
}
