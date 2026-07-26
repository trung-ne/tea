"use client";

import { useState } from "react";
import { ContactForm } from "@/components/shared/contact-modals/ContactForm";
import { CheckCircle2 } from "lucide-react";

export function FranchiseRegisterForm() {
  const [submitted, setSubmitted] = useState(false);

  if (submitted) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-brand-border p-10 text-center">
        <CheckCircle2 className="h-10 w-10 text-brand-primary" />
        <p className="font-bold text-brand-text">Đã gửi đăng ký thành công</p>
        <p className="text-sm text-brand-text-muted">Chúng tôi sẽ liên hệ lại với bạn trong thời gian sớm nhất.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-brand-border p-7 shadow-sm">
      <h3 className="mb-4 text-lg font-bold text-brand-text">Đăng ký nhượng quyền</h3>
      <ContactForm onSubmitted={() => setSubmitted(true)} />
    </div>
  );
}
