import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

type PaginationProps = {
  currentPage: number;
  totalPages: number;
  hrefFor: (page: number) => string;
};

export function Pagination({ currentPage, totalPages, hrefFor }: PaginationProps) {
  if (totalPages <= 1) return null;
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

  return (
    <nav className="mt-8 flex items-center justify-center gap-2" aria-label="pagination">
      {pages.map((page) => (
        <Link
          key={page}
          href={hrefFor(page)}
          className={cn(
            "flex h-9 w-9 items-center justify-center rounded-lg border text-sm font-medium",
            page === currentPage
              ? "border-brand-primary bg-brand-primary text-white"
              : "border-brand-border text-brand-text-muted hover:border-brand-primary hover:text-brand-primary",
          )}
        >
          {page}
        </Link>
      ))}
      {currentPage < totalPages ? (
        <Link
          href={hrefFor(currentPage + 1)}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-brand-border text-brand-text-muted hover:border-brand-primary hover:text-brand-primary"
          aria-label="Trang tiếp theo"
        >
          <ChevronRight className="h-4 w-4" />
        </Link>
      ) : null}
    </nav>
  );
}
