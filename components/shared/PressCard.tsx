import { Newspaper } from "lucide-react";

export function PressCard({ outlet, title }: { outlet: string; title: string }) {
  return (
    <div className="flex gap-3 rounded-2xl border border-brand-border p-4">
      <Newspaper className="mt-0.5 h-5 w-5 shrink-0 text-brand-primary" />
      <div>
        <p className="text-[11px] font-bold tracking-wide text-brand-primary-dark uppercase">{outlet}</p>
        <p className="mt-1 text-sm font-medium text-brand-text">{title}</p>
      </div>
    </div>
  );
}
