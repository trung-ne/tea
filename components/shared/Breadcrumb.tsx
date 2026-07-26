import Link from "next/link";
import { cn } from "@/lib/utils";

export type BreadcrumbItem = {
  label: string;
  href?: string;
};

export function Breadcrumb({ items, className }: { items: BreadcrumbItem[]; className?: string }) {
  return (
    <nav className={cn("text-xs text-brand-text-muted", className)} aria-label="breadcrumb">
      {items.map((item, i) => (
        <span key={i}>
          {item.href ? (
            <Link href={item.href} className="hover:text-brand-primary">
              {item.label}
            </Link>
          ) : (
            <span className="font-semibold text-brand-text">{item.label}</span>
          )}
          {i < items.length - 1 ? <span className="mx-1.5">/</span> : null}
        </span>
      ))}
    </nav>
  );
}
