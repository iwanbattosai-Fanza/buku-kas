import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/icon";
import { TYPE_META } from "@/lib/domain";
import { compactRupiah, formatDate, formatMonth, rupiah, signedRupiah, toNumber } from "@/lib/format";
import { getDashboard, getStore } from "@/lib/queries";

export const dynamic = "force-dynamic";

function Delta({ current, previous }: { current: number; previous: number }) {
  if (previous <= 0) {
    return <span className="font-body-sm text-[12px] text-on-surface-variant">Bulan pertama</span>;
  }
  const change = ((current - previous) / previous) * 100;
  const up = change >= 0;
  return (
    <span
      className={`inline-flex items-center gap-1 font-label-md text-[11px] ${
        up ? "text-[#10B981]" : "text-[#EF4444]"
      }`}
    >
      <Icon name={up ? "trendUp" : "trendDown"} size={13} />
      {Math.abs(change).toFixed(1)}% vs bulan lalu
    </span>
  );
}

export default async function DashboardPage() {
  const store = await getStore();
  const data = await getDashboard(toNumber(store.monthlyTarget));
  const now = new Date();
  const profit = data.monthIncome - data.monthExpense;
  const prevProfit = data.prevMonthIncome - data.prevMonthExpense;
  const targetPct =
    data.target > 0 ? Math.min(100, Math.round((data.monthIncome / data.target) * 100)) : 0;
  const chartMax = Math.max(
    1,
    ...data.series.map((point) => Math.max(point.income, point.expense)),
  );

  const cards: {
    label: string;
    value: number;
    icon: IconName;
    accent: string;
    footer: ReactNode;
  }[] = [
    {
      label: "Saldo Kas & Bank",
      value: data.balance,
      icon: "wallet",
      accent: "text-primary",
      footer: (
        <span className="font-body-sm text-[12px] text-on-surface-variant">
          Termasuk saldo awal semua akun
        </span>
      ),
    },
    {
      label: "Pemasukan Bulan Ini",
      value: data.monthIncome,
      icon: "trendUp",
      accent: "text-[#10B981]",
      footer: <Delta current={data.monthIncome} previous={data.prevMonthIncome} />,
    },
    {
      label: "Pengeluaran Bulan Ini",
      value: data.monthExpense,
      icon: "trendDown",
      accent: "text-[#EF4444]",
      footer: <Delta current={data.monthExpense} previous={data.prevMonthExpense} />,
    },
    {
      label: "Laba Bersih",
      value: profit,
      icon: "analytics",
      accent: profit >= 0 ? "text-[#10B981]" : "text-[#EF4444]",
      footer: <Delta current={profit} previous={prevProfit} />,
    },
  ];

  return (
    <>
      <div className="flex flex-col items-start justify-between gap-md sm:flex-row sm:items-end">
        <div>
          <p className="font-label-md text-label-md text-on-surface-variant uppercase">
            {formatMonth(now.getFullYear(), now.getMonth())}
          </p>
          <h1 className="mt-xs font-display-lg-mobile text-display-lg-mobile text-primary md:font-display-lg md:text-display-lg">
            Halo, {store.ownerName.split(" ")[0]} 👋
          </h1>
          <p className="mt-xs font-body-md text-body-md text-on-surface-variant">
            Ringkasan keuangan {store.storeName} hari ini.
          </p>
        </div>
        <div className="flex w-full gap-sm sm:w-auto">
          <Link href="/reports" className="btn-ghost">
            <Icon name="analytics" size={18} />
            Laporan
          </Link>
          <Link href="/transactions?new=1" className="btn-primary w-full justify-center sm:w-auto">
            <Icon name="plus" size={18} />
            Catat Transaksi
          </Link>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid gap-md sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="card flex flex-col gap-sm p-lg">
            <div className="flex items-center justify-between">
              <span className="font-label-md text-label-md text-on-surface-variant uppercase">
                {card.label}
              </span>
              <span className={`grid h-8 w-8 place-items-center rounded-lg bg-surface-container ${card.accent}`}>
                <Icon name={card.icon} size={17} />
              </span>
            </div>
            <p className={`font-numeric-data text-headline-md ${card.accent}`}>
              {rupiah(card.value)}
            </p>
            {card.footer}
          </div>
        ))}
      </div>

      <div className="grid gap-lg lg:grid-cols-[2fr_1fr]">
        {/* Chart */}
        <section className="card flex flex-col gap-md p-lg">
          <div className="flex flex-wrap items-center justify-between gap-sm">
            <div>
              <h2 className="font-headline-sm text-headline-sm text-primary">Arus Kas 14 Hari</h2>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                Perbandingan pemasukan dan pengeluaran harian.
              </p>
            </div>
            <div className="flex items-center gap-md font-body-sm text-[12px] text-on-surface-variant">
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#10B981]" /> Masuk
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#EF4444]" /> Keluar
              </span>
            </div>
          </div>

          <div className="flex h-56 items-end gap-1 sm:gap-2">
            {data.series.map((point) => (
              <div key={point.label} className="group flex flex-1 flex-col items-center gap-1">
                <div className="flex h-44 w-full items-end justify-center gap-[3px]">
                  <div
                    title={`Masuk ${rupiah(point.income)}`}
                    className="w-1/2 rounded-t bg-[#10B981]/85 transition-all group-hover:bg-[#10B981]"
                    style={{ height: `${Math.max(2, (point.income / chartMax) * 100)}%` }}
                  />
                  <div
                    title={`Keluar ${rupiah(point.expense)}`}
                    className="w-1/2 rounded-t bg-[#EF4444]/80 transition-all group-hover:bg-[#EF4444]"
                    style={{ height: `${Math.max(2, (point.expense / chartMax) * 100)}%` }}
                  />
                </div>
                <span className="font-body-sm text-[10px] text-on-surface-variant">
                  {point.label}
                </span>
              </div>
            ))}
          </div>

          <div className="rounded-lg border border-outline-variant bg-surface-container-low p-md">
            <div className="flex items-center justify-between font-body-sm text-body-sm">
              <span className="text-on-surface-variant">
                Target omzet bulan ini · {compactRupiah(data.target)}
              </span>
              <span className="font-numeric-data text-primary">{targetPct}%</span>
            </div>
            <div className="mt-sm h-2 w-full overflow-hidden rounded-full bg-surface-container-highest">
              <div
                className="h-full rounded-full bg-[#10B981] transition-all"
                style={{ width: `${targetPct}%` }}
              />
            </div>
          </div>
        </section>

        {/* Side panels */}
        <div className="flex flex-col gap-lg">
          <section className="card flex flex-col gap-sm p-lg">
            <h2 className="font-headline-sm text-headline-sm text-primary">Utang &amp; Piutang</h2>
            <div className="flex items-center justify-between rounded-lg border border-[#F59E0B]/25 bg-[#F59E0B]/10 p-md">
              <div>
                <p className="font-label-md text-label-md text-[#F59E0B] uppercase">
                  Piutang belum tertagih
                </p>
                <p className="font-numeric-data text-headline-sm text-on-surface">
                  {rupiah(data.openReceivable)}
                </p>
              </div>
              <Icon name="clock" size={22} className="text-[#F59E0B]" />
            </div>
            <div className="flex items-center justify-between rounded-lg border border-[#6366F1]/25 bg-[#6366F1]/10 p-md">
              <div>
                <p className="font-label-md text-label-md text-[#6366F1] uppercase">
                  Utang belum dibayar
                </p>
                <p className="font-numeric-data text-headline-sm text-on-surface">
                  {rupiah(data.openPayable)}
                </p>
              </div>
              <Icon name="warning" size={22} className="text-[#6366F1]" />
            </div>
            <Link
              href="/transactions?tab=debt"
              className="mt-xs font-label-md text-label-md text-primary uppercase hover:underline"
            >
              Lihat detail →
            </Link>
          </section>

          <section className="card flex flex-col gap-sm p-lg">
            <h2 className="font-headline-sm text-headline-sm text-primary">
              Pengeluaran Terbesar
            </h2>
            {data.topCategories.length === 0 ? (
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                Belum ada pengeluaran bulan ini.
              </p>
            ) : (
              data.topCategories.map((item) => {
                const pct = data.monthExpense > 0 ? (item.total / data.monthExpense) * 100 : 0;
                return (
                  <div key={item.category} className="flex flex-col gap-1">
                    <div className="flex items-center justify-between font-body-sm text-body-sm">
                      <span className="text-on-surface">{item.category}</span>
                      <span className="font-numeric-data text-on-surface-variant">
                        {compactRupiah(item.total)}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-container-highest">
                      <div
                        className="h-full rounded-full bg-primary-container"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </section>
        </div>
      </div>

      <div className="grid gap-lg lg:grid-cols-[2fr_1fr]">
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-outline-variant bg-surface-container-low px-lg py-md">
            <h2 className="font-headline-sm text-headline-sm text-primary">Transaksi Terbaru</h2>
            <Link
              href="/transactions"
              className="font-label-md text-label-md text-primary uppercase hover:underline"
            >
              Semua
            </Link>
          </div>
          <ul className="divide-y divide-outline-variant">
            {data.recent.length === 0 ? (
              <li className="px-lg py-md font-body-sm text-body-sm text-on-surface-variant">
                Belum ada transaksi.
              </li>
            ) : (
              data.recent.map((tx) => {
                const meta = TYPE_META[tx.type as keyof typeof TYPE_META];
                return (
                  <li key={tx.id} className="flex items-center gap-md px-lg py-sm">
                    <span className={`h-2 w-2 shrink-0 rounded-full ${meta.dot}`} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-numeric-data text-numeric-data text-on-surface">
                        {tx.description}
                      </p>
                      <p className="font-body-sm text-[12px] text-on-surface-variant">
                        {formatDate(tx.occurredAt)} · {tx.category}
                      </p>
                    </div>
                    <span
                      className={`font-numeric-data text-numeric-data font-semibold ${
                        tx.type === "income" || tx.type === "receivable"
                          ? "text-[#10B981]"
                          : "text-[#EF4444]"
                      }`}
                    >
                      {signedRupiah(tx.type, tx.amount)}
                    </span>
                  </li>
                );
              })
            )}
          </ul>
        </section>

        <section className="card flex flex-col gap-sm p-lg">
          <h2 className="font-headline-sm text-headline-sm text-primary">Stok Menipis</h2>
          {data.lowStock.length === 0 ? (
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Semua stok aman 👍
            </p>
          ) : (
            data.lowStock.map((item) => (
              <div
                key={item.name}
                className="flex items-center justify-between rounded-lg border border-outline-variant p-sm"
              >
                <div className="min-w-0">
                  <p className="truncate font-numeric-data text-body-sm text-on-surface">
                    {item.name}
                  </p>
                  <p className="font-body-sm text-[12px] text-on-surface-variant">
                    min. {item.minStock} {item.unit}
                  </p>
                </div>
                <span className="rounded-full border border-[#F59E0B]/25 bg-[#F59E0B]/10 px-2 py-0.5 font-label-md text-[11px] text-[#F59E0B]">
                  {item.stock} {item.unit}
                </span>
              </div>
            ))
          )}
          <Link
            href="/stock"
            className="mt-xs font-label-md text-label-md text-primary uppercase hover:underline"
          >
            Kelola stok →
          </Link>
        </section>
      </div>
    </>
  );
}
