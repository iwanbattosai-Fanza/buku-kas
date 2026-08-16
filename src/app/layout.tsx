import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { getAlerts, getStore } from "@/lib/queries";
import "./globals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "CashBook UMKM — Catatan Keuangan Usaha",
  description:
    "Aplikasi pembukuan sederhana untuk UMKM: catat pemasukan, pengeluaran, utang piutang, stok, dan laporan bulanan.",
};

const THEME_SCRIPT = `try{var t=localStorage.getItem('cashbook-theme');if(t==='dark'){document.documentElement.classList.add('dark')}}catch(e){}`;

export default async function RootLayout({ children }: { children: ReactNode }) {
  const [store, alerts] = await Promise.all([getStore(), getAlerts()]);

  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap"
          rel="stylesheet"
        />
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-screen antialiased">
        <Suspense fallback={null}>
          <AppShell
            storeName={store.storeName}
            ownerName={store.ownerName}
            alerts={alerts}
          >
            {children}
          </AppShell>
        </Suspense>
      </body>
    </html>
  );
}
