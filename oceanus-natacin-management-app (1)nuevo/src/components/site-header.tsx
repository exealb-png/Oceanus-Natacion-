"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/format";
import { InstallApp } from "@/components/install-app";
import {
  CalendarCheckIcon,
  HomeIcon,
  MoneyIcon,
  UsersIcon,
  WavesIcon,
} from "@/components/icons";

const LINKS = [
  { href: "/", label: "Inicio", icon: HomeIcon },
  { href: "/alumnos", label: "Alumnos", icon: UsersIcon },
  { href: "/asistencia", label: "Asistencia", icon: CalendarCheckIcon },
  { href: "/pagos", label: "Pagos", icon: MoneyIcon },
];

export function SiteHeader() {
  const pathname = usePathname() ?? "/";

  return (
    <header className="sticky top-0 z-30 border-b border-white/60 bg-white/80 backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-6xl items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-ocean-700 via-ocean-500 to-lagoon-400 text-white shadow-lg shadow-ocean-500/30">
            <WavesIcon className="h-6 w-6" />
          </span>
          <span className="hidden leading-tight sm:block">
            <span className="block font-display text-lg font-bold tracking-tight text-ocean-950">
              Oceanus
            </span>
            <span className="block text-[0.65rem] font-bold uppercase tracking-[0.24em] text-ocean-500">
              Natación
            </span>
          </span>
        </Link>

        <nav className="no-scrollbar ml-auto flex items-center gap-1 overflow-x-auto rounded-full bg-ocean-100/70 p-1">
          {LINKS.map((link) => {
            const active =
              link.href === "/"
                ? pathname === "/"
                : pathname === link.href || pathname.startsWith(`${link.href}/`);
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-full px-3 py-2 text-sm font-bold transition sm:px-4",
                  active
                    ? "bg-ocean-900 text-white shadow-md shadow-ocean-900/20"
                    : "text-ocean-700 hover:bg-white/80",
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{link.label}</span>
              </Link>
            );
          })}
        </nav>

        <InstallApp />
      </div>
    </header>
  );
}
