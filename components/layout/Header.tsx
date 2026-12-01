"use client";

import { usePathname } from "next/navigation";
import { Menu, Radio } from "lucide-react";

const TITLES: Array<{ match: string; title: string; subtitle: string }> = [
  { match: "/dashboard", title: "Dashboard", subtitle: "Portfolio overview" },
  { match: "/projects", title: "Projects", subtitle: "Building projects" },
  { match: "/floors", title: "Floors", subtitle: "Floor hierarchy" },
  { match: "/rooms", title: "Rooms", subtitle: "Room inventory" },
  { match: "/furniture", title: "Furniture", subtitle: "Furniture inventory" },
  { match: "/equipment", title: "Equipment", subtitle: "Equipment inventory" },
  { match: "/floor-plan", title: "Floor Plan Viewer", subtitle: "Visual layout editor" },
  { match: "/settings", title: "Settings", subtitle: "System configuration" },
];

interface HeaderProps {
  onMenuClick: () => void;
}

/** Top bar with page title, mobile menu trigger and connection indicator. */
export function Header({ onMenuClick }: HeaderProps) {
  const pathname = usePathname();
  const entry =
    TITLES.find((item) => pathname.startsWith(item.match)) ?? TITLES[0]!;

  return (
    <header className="sticky top-0 z-30 border-b border-gray-200 bg-white/90 backdrop-blur">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
        <button
          type="button"
          onClick={onMenuClick}
          className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-800 lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-semibold tracking-tight text-gray-900">
            {entry.title}
          </h1>
          <p className="hidden truncate text-xs text-gray-500 sm:block">
            {entry.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 ring-1 ring-inset ring-emerald-200">
          <Radio className="h-3.5 w-3.5 text-emerald-600" />
          <span className="text-xs font-medium text-emerald-700">
            n8n webhook
          </span>
        </div>
      </div>
    </header>
  );
}
