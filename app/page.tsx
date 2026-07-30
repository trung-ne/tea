import { BRAND } from "@/config/brand";
import { HeroSection } from "@/components/home/HeroSection";
import { Marquee } from "@/components/shared/Marquee";
import { FeatureCarousel } from "@/components/home/FeatureCarousel";
import { ScrollShowcase } from "@/components/home/ScrollShowcase";
import { OriginSection } from "@/components/home/OriginSection";
import { AboutTeaser } from "@/components/home/AboutTeaser";
import { FeaturedProducts } from "@/components/home/FeaturedProducts";
import { ConceptSection } from "@/components/home/ConceptSection";
import { StoreGallery } from "@/components/home/StoreGallery";
import { NewsPreview } from "@/components/home/NewsPreview";
import { FranchiseCTA } from "@/components/home/FranchiseCTA";

export default function Home() {
  return (
    <>
      <HeroSection />
      <Marquee text={`${BRAND.name} — ${BRAND.tagline}`} />
      <FeatureCarousel />
      <ScrollShowcase />
      <OriginSection />
      <AboutTeaser />
      <FeaturedProducts />
      <ConceptSection />
      <StoreGallery />
      <NewsPreview />
      <FranchiseCTA />
    </>
  );
}
