import Link from "next/link";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  label: string;
  value: number | string;
  icon: LucideIcon;
  hint?: string;
  href: string;
  tint: string;
}

/** Dashboard summary card linking to the related management page. */
export function StatCard({
  label,
  value,
  icon: Icon,
  hint,
  href,
  tint,
}: StatCardProps) {
  return (
    <Link
      href={href}
      className="group rounded-xl bg-white p-5 ring-1 ring-gray-200 transition hover:ring-blue-300 hover:shadow-sm"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-gray-500">{label}</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-gray-900">
            {value}
          </p>
          {hint ? (
            <p className="mt-1 text-xs text-gray-400">{hint}</p>
          ) : null}
        </div>
        <span
          className={cn(
            "flex h-11 w-11 items-center justify-center rounded-xl transition group-hover:scale-105",
            tint,
          )}
        >
          <Icon className="h-5 w-5" />
        </span>
      </div>
    </Link>
  );
}
