"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

type ModalType = "contact" | "quote" | "consultation" | null;

type ContactModalsState = {
  openContact: () => void;
  openQuote: (productName?: string) => void;
  openConsultation: () => void;
  close: () => void;
  activeModal: ModalType;
  quoteProductName: string;
};

const ContactModalsContext = createContext<ContactModalsState | null>(null);

export function ContactModalsProvider({ children }: { children: ReactNode }) {
  const [activeModal, setActiveModal] = useState<ModalType>(null);
  const [quoteProductName, setQuoteProductName] = useState("");

  const value: ContactModalsState = {
    activeModal,
    quoteProductName,
    openContact: () => setActiveModal("contact"),
    openQuote: (productName = "") => {
      setQuoteProductName(productName);
      setActiveModal("quote");
    },
    openConsultation: () => setActiveModal("consultation"),
    close: () => setActiveModal(null),
  };

  return <ContactModalsContext.Provider value={value}>{children}</ContactModalsContext.Provider>;
}

export function useContactModals() {
  const ctx = useContext(ContactModalsContext);
  if (!ctx) throw new Error("useContactModals phải dùng trong ContactModalsProvider");
  return ctx;
}
