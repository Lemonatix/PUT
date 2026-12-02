import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "PUT – Plan ur time",
  description: "Uni, Hobbys und Freunde an einem Ort planen.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "PUT", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#2563eb",
};

const nav = [
  { href: "/", label: "Kalender" },
  { href: "/planung", label: "Planung" },
  { href: "/uni", label: "Uni" },
  { href: "/hobbys", label: "Hobbys" },
  { href: "/freunde", label: "Freunde" },
  { href: "/einstellungen", label: "Einstellungen" },
];

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="de">
      <body className={`${geistSans.variable} antialiased`}>
        <header className="border-b border-black/10 dark:border-white/10">
          <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3">
            <Link href="/" className="text-lg font-semibold tracking-tight">
              PUT <span className="font-normal text-black/50 dark:text-white/50">· Plan ur time</span>
            </Link>
            <nav className="flex gap-4 text-sm">
              {nav.map((n) => (
                <Link key={n.href} href={n.href} className="hover:underline">
                  {n.label}
                </Link>
              ))}
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
      </body>
    </html>
  );
}
