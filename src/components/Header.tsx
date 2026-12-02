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
        <nav className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`hover:underline ${pathname === n.href ? "font-semibold" : ""}`}
            >
              {n.label}
            </Link>
          ))}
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
