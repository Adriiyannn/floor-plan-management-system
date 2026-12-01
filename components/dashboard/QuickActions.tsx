import Link from "next/link";
import {
  DoorOpen,
  Map,
  Plus,
  type LucideIcon,
} from "lucide-react";

interface Action {
  href: string;
  label: string;
  description: string;
  icon: LucideIcon;
}

const ACTIONS: Action[] = [
  {
    href: "/projects",
    label: "New project",
    description: "Start a building project",
    icon: Plus,
  },
  {
    href: "/rooms",
    label: "Add room",
    description: "Register a room",
    icon: DoorOpen,
  },
  {
    href: "/floor-plan",
    label: "Open viewer",
    description: "Inspect a layout",
    icon: Map,
  },
];

/** Short-cuts to the most common workflows. */
export function QuickActions() {
  return (
    <div className="rounded-xl bg-white p-5 ring-1 ring-gray-200">
      <h2 className="text-sm font-semibold text-gray-900">Quick actions</h2>
      <div className="mt-4 grid gap-3">
        {ACTIONS.map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.href + action.label}
              href={action.href}
              className="group flex items-center gap-3 rounded-lg border border-gray-100 bg-gray-50/60 px-3.5 py-3 transition hover:border-blue-200 hover:bg-blue-50"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-blue-600 ring-1 ring-gray-200 transition group-hover:ring-blue-200">
                <Icon className="h-[18px] w-[18px]" />
              </span>
              <span>
                <span className="block text-sm font-medium text-gray-900">
                  {action.label}
                </span>
                <span className="block text-xs text-gray-500">
                  {action.description}
                </span>
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
