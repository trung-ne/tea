"use client";

import { Button } from "@/components/ui/button";
import { useContactModals } from "@/components/shared/contact-modals/context";

export function QuoteConsultButtons({ productName }: { productName: string }) {
  const { openQuote, openConsultation } = useContactModals();

  return (
    <div className="mt-6 flex flex-wrap gap-3.5">
      <Button className="rounded-full" onClick={() => openQuote(productName)}>
        Yêu cầu báo giá
      </Button>
      <Button variant="outline" className="rounded-full" onClick={() => openConsultation()}>
        Tư vấn cho tôi
      </Button>
    </div>
  );
}
