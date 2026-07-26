import type { FranchiseAdvantage, FranchiseModel, FranchiseStep } from "@/types/franchise";

export const FRANCHISE_MODELS: FranchiseModel[] = [
  {
    key: "khong-gian",
    title: "Cửa hàng bán không gian",
    area: "Diện tích từ 60m² trở lên",
    description: "Phù hợp nhà đầu tư có ngân sách lớn, hướng tới xây dựng thương hiệu lâu dài.",
    highlights: [
      "Phù hợp ngân sách đầu tư lớn",
      "Trải nghiệm khách hàng tại chỗ, có chỗ ngồi",
      "Xây dựng thương hiệu địa phương lâu dài",
    ],
    featured: true,
  },
  {
    key: "mang-di",
    title: "Cửa hàng bán mang đi",
    area: "Diện tích dưới 60m²",
    description: "Phù hợp ngân sách vừa và nhỏ, thu hồi vốn nhanh.",
    highlights: [
      "Phù hợp ngân sách vừa và nhỏ",
      "Thu hồi vốn nhanh, vận hành đơn giản",
      "Tối ưu cho khu vực đông người qua lại",
    ],
  },
];

export const FRANCHISE_STEPS: FranchiseStep[] = [
  { order: 1, title: "Liên hệ" },
  { order: 2, title: "Cung cấp thông tin" },
  { order: 3, title: "Tư vấn" },
  { order: 4, title: "Khảo sát mặt bằng" },
  { order: 5, title: "Đàm phán" },
  { order: 6, title: "Ký hợp đồng" },
  { order: 7, title: "Thi công" },
  { order: 8, title: "Hỗ trợ vận hành" },
];

export const FRANCHISE_ADVANTAGES: FranchiseAdvantage[] = [
  { title: "Thương hiệu uy tín", description: "Hệ thống cửa hàng phát triển nhanh trên toàn quốc." },
  { title: "Nguyên liệu chính hãng", description: "Công thức độc quyền, chất lượng đồng nhất mọi cửa hàng." },
  { title: "Dịch vụ tận tâm", description: "Đào tạo và hỗ trợ vận hành xuyên suốt quá trình hợp tác." },
  { title: "Quy trình chuẩn hoá", description: "Vận hành theo tiêu chuẩn thống nhất, dễ nhân rộng." },
];
