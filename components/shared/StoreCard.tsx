import type { Store } from "@/types/store";

export function StoreCard({ store }: { store: Store }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-brand-border shadow-sm">
      <div className="h-28 bg-brand-cream-dark" />
      <div className="p-4">
        <p className="text-sm font-bold text-brand-text">{store.name}</p>
        <p className="mt-1 text-[13px] text-brand-text-muted">{store.address}</p>
        <p className="mt-1 text-[13px] font-semibold text-brand-primary">{store.phone}</p>
      </div>
    </div>
  );
}
