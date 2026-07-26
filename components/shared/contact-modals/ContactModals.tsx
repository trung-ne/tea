"use client";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useContactModals } from "@/components/shared/contact-modals/context";
import { ContactForm } from "@/components/shared/contact-modals/ContactForm";
import { QuoteForm } from "@/components/shared/contact-modals/QuoteForm";
import { ConsultationForm } from "@/components/shared/contact-modals/ConsultationForm";

/** Render 3 modal dùng chung toàn site — đặt 1 lần ở root layout. */
export function ContactModals() {
  const { activeModal, quoteProductName, close } = useContactModals();

  return (
    <>
      <Dialog open={activeModal === "contact"} onOpenChange={(open) => !open && close()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Liên hệ với chúng tôi</DialogTitle>
          </DialogHeader>
          <ContactForm onSubmitted={close} />
        </DialogContent>
      </Dialog>

      <Dialog open={activeModal === "quote"} onOpenChange={(open) => !open && close()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Yêu cầu báo giá</DialogTitle>
          </DialogHeader>
          <QuoteForm defaultProductName={quoteProductName} onSubmitted={close} />
        </DialogContent>
      </Dialog>

      <Dialog open={activeModal === "consultation"} onOpenChange={(open) => !open && close()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tư vấn cho tôi</DialogTitle>
          </DialogHeader>
          <ConsultationForm onSubmitted={close} />
        </DialogContent>
      </Dialog>
    </>
  );
}

export { ContactModalsProvider, useContactModals } from "@/components/shared/contact-modals/context";
