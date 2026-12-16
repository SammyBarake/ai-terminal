import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Terminal",
  description: "Private AI intelligence terminal: models, pricing, benchmarks, companies, news, status and a 3D globe.",
};

const NAV = [
  ["/", "Overview"],
  ["/models", "Models"],
  ["/pricing", "Pricing"],
  ["/benchmarks", "Benchmarks"],
  ["/news", "News"],
  ["/status", "Status"],
  ["/companies", "Companies"],
  ["/plans", "Plans"],
  ["/globe", "Globe"],
  ["/sources", "Sources"],
] as const;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <div className="flex min-h-screen">
          <aside className="hidden w-52 shrink-0 border-r border-line bg-panel/60 md:block">
            <div className="px-4 py-4">
              <Link href="/" className="font-mono text-sm font-semibold tracking-tight">
                <span className="text-accent">▣</span> AI TERMINAL
              </Link>
              <div className="mt-0.5 font-mono text-[0.625rem] uppercase tracking-wider text-muted">private · non-commercial</div>
            </div>
            <nav className="px-2">
              {NAV.map(([href, label]) => (
                <Link key={href} href={href} className="block rounded px-2 py-1.5 font-mono text-[0.8125rem] text-muted hover:bg-panel-2 hover:text-ink">
                  {label}
                </Link>
              ))}
            </nav>
          </aside>
          <div className="min-w-0 flex-1">
            <header className="flex items-center gap-3 overflow-x-auto border-b border-line px-4 py-2 md:hidden">
              {NAV.map(([href, label]) => (
                <Link key={href} href={href} className="whitespace-nowrap font-mono text-xs text-muted hover:text-ink">
                  {label}
                </Link>
              ))}
            </header>
            <main className="mx-auto max-w-[1400px] px-4 py-6 md:px-8">{children}</main>
            <footer className="mx-auto max-w-[1400px] px-4 pb-8 pt-4 text-xs text-muted md:px-8">
              Data from the sources listed on the <Link href="/sources" className="underline">Sources</Link> page, each under its own licence. Personal, non-commercial use only.
            </footer>
          </div>
        </div>
      </body>
    </html>
  );
}
