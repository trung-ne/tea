import { Phone, MessageCircle } from "lucide-react";
import { BRAND } from "@/config/brand";

export function FloatingContactButtons() {
  return (
    <div className="fixed bottom-6 right-5 z-30 flex flex-col gap-2.5">
      <a
        href={BRAND.hotlineHref}
        aria-label="Gọi hotline"
        className="flex h-13 w-13 items-center justify-center rounded-full bg-brand-primary text-white shadow-lg"
        style={{ width: 52, height: 52 }}
      >
        <Phone className="h-5 w-5" />
      </a>
      <a
        href={BRAND.social.zalo}
        aria-label="Chat Zalo"
        className="flex items-center justify-center rounded-full bg-[#0068FF] text-white shadow-lg"
        style={{ width: 52, height: 52 }}
      >
        <span className="text-[11px] font-extrabold">Zalo</span>
      </a>
      <a
        href={BRAND.social.facebook}
        aria-label="Chat Messenger"
        className="flex items-center justify-center rounded-full bg-brand-primary-dark text-white shadow-lg"
        style={{ width: 52, height: 52 }}
      >
        <MessageCircle className="h-5 w-5" />
      </a>
    </div>
  );
}
