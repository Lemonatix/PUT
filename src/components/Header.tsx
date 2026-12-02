"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/app/login/actions";

const nav = [
  { href: "/", label: "Kalender" },
  { href: "/planung", label: "Planung" },
  { href: "/uni", label: "Uni" },
  { href: "/hobbys", label: "Hobbys" },
  { href: "/freunde", label: "Freunde" },
  { href: "/einstellungen", label: "Einstellungen" },
];

export default function Header() {
  const pathname = usePathname();
  // Auf der Login-Seite keine Links zeigen: Next.js würde sie sonst vorab laden, bekäme
  // ohne Anmeldung nur Weiterleitungen zum Login zurück und würde diese nach dem Login weiterverwenden.
  if (pathname === "/login") {
    return (
      <header className="border-b border-black/10 dark:border-white/10">
        <div className="mx-auto max-w-6xl px-4 py-3 text-lg font-semibold tracking-tight">
          PUT <span className="font-normal text-black/50 dark:text-white/50">· Plan ur time</span>
        </div>
      </header>
    );
  }

  return (
    <header className="border-b border-black/10 dark:border-white/10">
      <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          PUT <span className="hidden font-normal text-black/50 sm:inline dark:text-white/50">· Plan ur time</span>
        </Link>
        <nav className="flex flex-wrap gap-x-1 gap-y-1 text-sm">
          {nav.map((n) => {
            const active = n.href === "/" ? pathname === "/" : pathname.startsWith(n.href);
            return (
            <Link
              key={n.href}
              href={n.href}
              className={`rounded-md px-2 py-1 ${
                active
                  ? "bg-blue-600/10 font-semibold text-blue-700 dark:bg-blue-400/15 dark:text-blue-300"
                  : "hover:bg-black/5 dark:hover:bg-white/10"
              }`}
            >
              {n.label}
            </Link>
            );
          })}
        </nav>
        <button
          type="button"
          onClick={async () => {
            await logout();
            // Vollständig neu laden, damit keine zwischengespeicherten Seiten übrig bleiben
            window.location.assign("/login");
          }}
          className="ml-auto text-sm text-black/50 hover:underline dark:text-white/50"
        >
          Abmelden
        </button>
      </div>
    </header>
  );
}
