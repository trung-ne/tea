import { HeroSection } from "@/components/home/HeroSection";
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
