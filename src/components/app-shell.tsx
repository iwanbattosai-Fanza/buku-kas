"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/icon";

type NavItem = { href: string; label: string; icon: IconName };

const NAV: NavItem[] = [
  { href: "/", label: "Dashboard", icon: "dashboard" },
  { href: "/transactions", label: "Transactions", icon: "receipt" },
  { href: "/stock", label: "Stock", icon: "inventory" },
  { href: "/reports", label: "Reports", icon: "analytics" },
  { href: "/accounts", label: "Accounts", icon: "wallet" },
  { href: "/settings", label: "Settings", icon: "settings" },
];

export type ShellAlert = { title: string; detail: string; tone: "warn" | "info" };

export function AppShell({
  storeName,
  ownerName,
  alerts,
  children,
}: {
  storeName: string;
  ownerName: string;
  alerts: ShellAlert[];
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const bellRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  useEffect(() => {
    setDrawerOpen(false);
    setBellOpen(false);
  }, [pathname]);

  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (bellRef.current && !bellRef.current.contains(event.target as Node)) {
        setBellOpen(false);
      }
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      window.localStorage.setItem("cashbook-theme", next ? "dark" : "light");
    } catch {
      /* ignore */
    }
  }

  function submitSearch(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = query.trim();
    router.push(trimmed ? `/transactions?q=${encodeURIComponent(trimmed)}` : "/transactions");
  }

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const navList = (
    <ul className="space-y-sm">
      {NAV.map((item) => {
        const active = isActive(item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              className={
                active
                  ? "flex items-center rounded-l border-r-4 border-primary bg-surface-container-low px-4 py-3 font-bold text-primary transition-colors"
                  : "flex items-center rounded px-4 py-3 text-on-surface-variant transition-colors duration-200 ease-in-out hover:bg-surface-container hover:text-primary"
              }
            >
              <Icon name={item.icon} className="mr-sm" filled={false} />
              <span className="font-label-md text-label-md uppercase">{item.label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );

  const brand = (
    <div className="flex items-center gap-sm border-b border-outline-variant p-lg">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-primary-container text-white">
        <Icon name="bank" size={20} />
      </span>
      <span className="truncate font-headline-sm text-headline-sm font-bold text-primary">
        {storeName}
      </span>
    </div>
  );

  return (
    <div className="flex min-h-screen">
      {/* ---------- Desktop sidebar ---------- */}
      <nav className="fixed top-0 left-0 z-50 hidden h-full w-64 flex-col border-r border-outline-variant bg-surface-container-lowest md:flex">
        {brand}
        <div className="flex-1 overflow-y-auto px-md py-lg">{navList}</div>
        <div className="border-t border-outline-variant p-md">
          <Link href="/transactions?new=1" className="btn-primary w-full">
            <Icon name="plus" size={18} />
            New Transaction
          </Link>
        </div>
      </nav>

      {/* ---------- Mobile drawer ---------- */}
      {drawerOpen ? (
        <div className="fixed inset-0 z-[90] md:hidden">
          <button
            aria-label="Tutup menu"
            className="absolute inset-0 animate-fade-in bg-primary/40 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
          />
          <nav className="absolute top-0 left-0 flex h-full w-72 animate-pop-in flex-col border-r border-outline-variant bg-surface-container-lowest">
            {brand}
            <div className="flex-1 overflow-y-auto px-md py-lg">{navList}</div>
            <div className="border-t border-outline-variant p-md">
              <Link href="/transactions?new=1" className="btn-primary w-full">
                <Icon name="plus" size={18} />
                New Transaction
              </Link>
            </div>
          </nav>
        </div>
      ) : null}

      {/* ---------- Main ---------- */}
      <main className="flex min-h-screen flex-1 flex-col md:ml-64">
        <header className="sticky top-0 z-40 flex h-16 w-full items-center justify-between border-b border-outline-variant bg-surface/80 px-md py-base backdrop-blur-md">
          <div className="flex items-center gap-md">
            <button
              className="icon-btn md:hidden"
              onClick={() => setDrawerOpen(true)}
              aria-label="Buka menu"
            >
              <Icon name="menu" size={22} />
            </button>
            <div className="hidden font-headline-sm text-headline-sm font-extrabold text-primary md:block">
              CashBook UMKM
            </div>
          </div>

          <form onSubmit={submitSearch} className="mx-md hidden max-w-md flex-1 sm:block">
            <div className="relative w-full">
              <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-outline">
                <Icon name="search" size={18} />
              </span>
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="w-full rounded-full border border-outline-variant bg-surface-container-lowest py-xs pr-md pl-xl font-body-sm text-body-sm text-on-surface outline-none transition-all placeholder:text-outline focus:border-primary focus:ring-1 focus:ring-primary"
                placeholder="Cari transaksi..."
                type="text"
              />
            </div>
          </form>

          <div className="flex items-center gap-sm">
            <button onClick={toggleTheme} className="icon-btn" aria-label="Ganti tema">
              <Icon name={dark ? "sun" : "moon"} size={20} />
            </button>

            <div className="relative" ref={bellRef}>
              <button
                onClick={() => setBellOpen((open) => !open)}
                className="icon-btn relative"
                aria-label="Notifikasi"
              >
                <Icon name="bell" size={20} />
                {alerts.length > 0 ? (
                  <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-[#EF4444]" />
                ) : null}
              </button>
              {bellOpen ? (
                <div className="absolute right-0 mt-2 w-72 animate-pop-in overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest shadow-xl">
                  <div className="border-b border-outline-variant bg-surface-container-low px-md py-sm font-label-md text-label-md text-on-surface-variant uppercase">
                    Notifikasi
                  </div>
                  {alerts.length === 0 ? (
                    <p className="px-md py-lg text-center font-body-sm text-body-sm text-on-surface-variant">
                      Tidak ada notifikasi baru 🎉
                    </p>
                  ) : (
                    <ul className="max-h-72 divide-y divide-outline-variant overflow-y-auto">
                      {alerts.map((alert, index) => (
                        <li key={index} className="flex gap-sm px-md py-sm">
                          <span
                            className={
                              alert.tone === "warn"
                                ? "mt-0.5 text-[#F59E0B]"
                                : "mt-0.5 text-[#6366F1]"
                            }
                          >
                            <Icon name={alert.tone === "warn" ? "warning" : "clock"} size={18} />
                          </span>
                          <div>
                            <p className="font-numeric-data text-body-sm text-on-surface">
                              {alert.title}
                            </p>
                            <p className="font-body-sm text-[12px] text-on-surface-variant">
                              {alert.detail}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ) : null}
            </div>

            <Link
              href="/settings"
              title={ownerName}
              className="ml-xs grid h-8 w-8 place-items-center overflow-hidden rounded-full border border-outline-variant bg-primary-container font-label-md text-[12px] text-white"
            >
              {ownerName
                .split(" ")
                .slice(0, 2)
                .map((part) => part[0])
                .join("")
                .toUpperCase()}
            </Link>
          </div>
        </header>

        <div className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-lg p-md md:p-lg lg:p-xl">
          {children}
        </div>
      </main>
    </div>
  );
}
