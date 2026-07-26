import type { NewsArticle, NewsCategory } from "@/types/news";

export const NEWS_CATEGORIES: NewsCategory[] = [
  { slug: "san-pham", name: "Sản phẩm" },
  { slug: "tin-nhuong-quyen", name: "Tin Nhượng quyền" },
  { slug: "tin-demo-tea", name: "Tin Demo Tea" },
  { slug: "uu-dai-khuyen-mai", name: "Ưu đãi - khuyến mãi" },
];

export const NEWS_ARTICLES: NewsArticle[] = [
  {
    slug: "demo-tea-ra-mat-bo-nhan-dien-moi",
    title: "Demo Tea chính thức ra mắt bộ nhận diện thương hiệu mới",
    categorySlug: "tin-demo-tea",
    excerpt: "Thông báo chính thức về logo và bộ nhận diện thương hiệu mới của Demo Tea.",
    content: [
      "Demo Tea chính thức công bố bộ nhận diện thương hiệu mới, đồng bộ trên toàn hệ thống cửa hàng.",
      "Bộ nhận diện mới tập trung vào màu xanh lá tươi mới, thể hiện sự tươi mới và năng lượng trong từng ly trà.",
    ],
    publishedAt: "2026-07-20",
  },
  {
    slug: "le-cong-bo-chinh-sach-nhuong-quyen-2026",
    title: "Lễ công bố chính sách nhượng quyền 2026 của Demo Tea",
    categorySlug: "tin-nhuong-quyen",
    excerpt: "Cập nhật chính sách hợp tác nhượng quyền mới nhất dành cho nhà đầu tư.",
    content: [
      "Demo Tea công bố chính sách nhượng quyền năm 2026 với nhiều ưu đãi hỗ trợ nhà đầu tư mới.",
      "Chính sách mới rút ngắn thời gian setup cửa hàng và tăng hỗ trợ marketing giai đoạn khai trương.",
    ],
    publishedAt: "2026-07-18",
  },
  {
    slug: "ra-mat-dong-tra-olong-moi",
    title: "Ra mắt dòng trà Ô Long mới tại Demo Tea",
    categorySlug: "san-pham",
    excerpt: "Bộ sưu tập trà Ô Long đỏ vải, đỏ sữa chính thức lên kệ toàn hệ thống.",
    content: [
      "Demo Tea giới thiệu dòng sản phẩm trà Ô Long mới, chọn nguyên liệu từ những vùng trà nổi tiếng.",
      "Sản phẩm mới có mặt tại tất cả cửa hàng trên toàn quốc từ đầu tháng này.",
    ],
    publishedAt: "2026-07-15",
  },
  {
    slug: "mua-1-tang-1-thu-ba-hang-tuan",
    title: "Mua 1 tặng 1 mỗi thứ Ba hàng tuần",
    categorySlug: "uu-dai-khuyen-mai",
    excerpt: "Chương trình ưu đãi mua 1 tặng 1 áp dụng toàn hệ thống mỗi thứ Ba.",
    content: [
      "Từ tháng 7/2026, Demo Tea triển khai chương trình mua 1 tặng 1 vào mỗi thứ Ba hàng tuần.",
      "Áp dụng cho toàn bộ menu, không giới hạn số lượng hoá đơn.",
    ],
    publishedAt: "2026-07-10",
  },
  {
    slug: "quy-trinh-tuyen-chon-nguyen-lieu",
    title: "Quy trình tuyển chọn nguyên liệu tại Demo Tea",
    categorySlug: "san-pham",
    excerpt: "Tìm hiểu quy trình kiểm định chất lượng nguyên liệu đầu vào.",
    content: [
      "Mỗi lô nguyên liệu tại Demo Tea đều trải qua quy trình kiểm định nghiêm ngặt trước khi đưa vào sử dụng.",
    ],
    publishedAt: "2026-07-05",
  },
  {
    slug: "ho-tro-mat-bang-cho-nha-dau-tu-moi",
    title: "Demo Tea hỗ trợ khảo sát mặt bằng miễn phí cho nhà đầu tư mới",
    categorySlug: "tin-nhuong-quyen",
    excerpt: "Chính sách hỗ trợ khảo sát và tư vấn mặt bằng dành cho đối tác nhượng quyền.",
    content: [
      "Đội ngũ chuyên trách của Demo Tea sẽ trực tiếp khảo sát mặt bằng và tư vấn miễn phí cho nhà đầu tư đăng ký nhượng quyền.",
    ],
    publishedAt: "2026-06-28",
  },
];

export function getNewsByCategory(categorySlug?: string): NewsArticle[] {
  if (!categorySlug || categorySlug === "tat-ca") return NEWS_ARTICLES;
  return NEWS_ARTICLES.filter((a) => a.categorySlug === categorySlug);
}

export function getNewsBySlug(slug: string): NewsArticle | undefined {
  return NEWS_ARTICLES.find((a) => a.slug === slug);
}

export function getRelatedNews(article: NewsArticle, limit = 3): NewsArticle[] {
  return NEWS_ARTICLES.filter((a) => a.slug !== article.slug).slice(0, limit);
}
