import type { Product } from "@/payload-types";

/** Hangul names for the shop's categories, shown as small decorative captions. New categories simply have none. */
const CATEGORY_KO: Record<string, string> = {
  cleansers: "클렌저",
  toners: "토너",
  serums: "세럼",
  moisturisers: "크림",
  suncare: "선케어",
  treatments: "트리트먼트",
  sets: "세트",
  hair: "헤어 케어",
  body: "바디 케어",
  lips: "립 케어",
  eyes: "아이 케어",
};

export const categoryKorean = (slug?: string | null) => (slug ? CATEGORY_KO[slug] : undefined);

/** Section captions, next to the translated headings. */
export const SECTION_KO = {
  bestsellers: "사랑받는 제품",
  routine: "다섯 단계 루틴",
  sets: "루틴 세트",
  ingredients: "자연의 재료",
  newest: "신제품",
  story: "순한 스킨케어",
  reviews: "고객 후기",
  shop: "모든 제품",
  hero: "한국 스킨케어",
  brands: "브랜드",
  categories: "카테고리",
} as const;

export function productCategory(product: Pick<Product, "categories">) {
  const first = product.categories?.[0];
  return typeof first === "object" && first !== null ? first : undefined;
}
