export function TeamCard({ name, role }: { name: string; role: string }) {
  return (
    <div className="rounded-2xl bg-brand-cream p-5 text-center">
      <div className="mx-auto h-20 w-20 rounded-full bg-brand-cream-dark" />
      <p className="mt-3 text-sm font-bold text-brand-text">{name}</p>
      <p className="text-xs text-brand-text-muted">{role}</p>
    </div>
  );
}
