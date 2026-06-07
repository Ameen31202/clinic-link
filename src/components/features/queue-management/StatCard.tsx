import type { LucideIcon } from 'lucide-react';

export function StatCard({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div className="p-3 rounded-xl border bg-card hover:shadow-md transition-shadow">
      <div className="flex items-center gap-2.5 mb-2">
        <div className={`size-8 rounded-lg ${color} flex items-center justify-center`}>
          <Icon className="size-3.5 text-white" />
        </div>
        <p className="text-[11px] text-muted-foreground">{label}</p>
      </div>
      <p className="text-2xl font-bold tabular-nums">{value}</p>
    </div>
  );
}
