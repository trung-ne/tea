"use client";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { ContactForm } from "@/components/shared/contact-modals/ContactForm";

export function ContactPageForm() {
  const [submitted, setSubmitted] = useState(false);

  if (submitted) {
    return (
      <div className="flex flex-col items-center gap-3 py-6 text-center">
        <CheckCircle2 className="h-10 w-10 text-brand-primary" />
        <p className="font-bold text-brand-text">Đã gửi liên hệ thành công</p>
        <p className="text-sm text-brand-text-muted">Chúng tôi sẽ phản hồi trong thời gian sớm nhất.</p>
      </div>
    );
  }

  return <ContactForm onSubmitted={() => setSubmitted(true)} />;
}
