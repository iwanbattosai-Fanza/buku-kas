import Link from "next/link";
import { Icon } from "@/components/icon";
import { MonthPicker } from "@/components/month-picker";
import { compactRupiah, formatMonth, rupiah } from "@/lib/format";
import { getReport } from "@/lib/queries";

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;

function parseMonth(raw: string | undefined) {
  const now = new Date();
  if (raw && /^\d{4}-\d{2}$/.test(raw)) {
    const [year, month] = raw.split("-").map(Number);
    if (year > 1970 && month >= 1 && month <= 12) return { year, month: month - 1 };
  }
  return { year: now.getFullYear(), month: now.getMonth() };
}

function CategoryList({
  title,
  rows,
  total,
  color,
}: {
  title: string;
  rows: { category: string; total: number }[];
  total: number;
  color: string;
}) {
  return (
    <section className="card flex flex-col gap-sm p-lg">
      <h2 className="font-headline-sm text-headline-sm text-primary">{title}</h2>
      {rows.length === 0 ? (
        <p className="font-body-sm text-body-sm text-on-surface-variant">
          Tidak ada data pada periode ini.
        </p>
      ) : (
        rows.map((row) => {
          const pct = total > 0 ? (row.total / total) * 100 : 0;
          return (
            <div key={row.category} className="flex flex-col gap-1">
              <div className="flex items-center justify-between font-body-sm text-body-sm">
                <span className="text-on-surface">{row.category}</span>
                <span className="font-numeric-data text-on-surface-variant">
                  {rupiah(row.total)} · {pct.toFixed(0)}%
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-container-highest">
                <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })
      )}
    </section>
  );
}

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const rawMonth = Array.isArray(params.month) ? params.month[0] : params.month;
  const { year, month } = parseMonth(rawMonth);
  const report = await getReport(year, month);

  const monthValue = `${year}-${String(month + 1).padStart(2, "0")}`;
  const profit = report.income - report.expense;
  const margin = report.income > 0 ? (profit / report.income) * 100 : 0;
  const chartMax = Math.max(
    1,
    ...report.daily.map((day) => Math.max(day.income, day.expense)),
  );
  const daysInMonth = report.daily.length;
  const from = `${monthValue}-01`;
  const to = `${monthValue}-${String(daysInMonth).padStart(2, "0")}`;

  return (
    <>
      <div className="flex flex-col items-start justify-between gap-md sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display-lg-mobile text-display-lg-mobile text-primary md:font-display-lg md:text-display-lg">
            Laporan Bulanan
          </h1>
          <p className="mt-xs font-body-md text-body-md text-on-surface-variant">
            Rekap performa usaha periode {formatMonth(year, month)}.
          </p>
        </div>
        <div className="flex w-full flex-wrap items-center gap-sm sm:w-auto">
          <MonthPicker value={monthValue} />
          <a className="btn-ghost" href={`/api/transactions/export?from=${from}&to=${to}`}>
            <Icon name="download" size={18} />
            Unduh CSV
          </a>
        </div>
      </div>

      <div className="grid gap-md sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total Pemasukan", value: rupiah(report.income), tone: "text-[#10B981]" },
          { label: "Total Pengeluaran", value: rupiah(report.expense), tone: "text-[#EF4444]" },
          {
            label: "Laba Bersih",
            value: rupiah(profit),
            tone: profit >= 0 ? "text-[#10B981]" : "text-[#EF4444]",
          },
          {
            label: "Margin Laba",
            value: `${margin.toFixed(1)}%`,
            tone: "text-primary",
          },
        ].map((card) => (
          <div key={card.label} className="card flex flex-col gap-xs p-lg">
            <span className="font-label-md text-label-md text-on-surface-variant uppercase">
              {card.label}
            </span>
            <span className={`font-numeric-data text-headline-md ${card.tone}`}>{card.value}</span>
          </div>
        ))}
      </div>

      <section className="card flex flex-col gap-md p-lg">
        <div className="flex flex-wrap items-center justify-between gap-sm">
          <div>
            <h2 className="font-headline-sm text-headline-sm text-primary">Arus Kas Harian</h2>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              {report.transactionCount} transaksi tercatat bulan ini.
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
        <div className="hide-scrollbar overflow-x-auto">
          <div className="flex h-52 min-w-[640px] items-end gap-1">
            {report.daily.map((day) => (
              <div key={day.day} className="group flex flex-1 flex-col items-center gap-1">
                <div className="flex h-40 w-full items-end justify-center gap-[2px]">
                  <div
                    title={`Tgl ${day.day} · masuk ${rupiah(day.income)}`}
                    className="w-1/2 rounded-t bg-[#10B981]/85"
                    style={{ height: `${Math.max(2, (day.income / chartMax) * 100)}%` }}
                  />
                  <div
                    title={`Tgl ${day.day} · keluar ${rupiah(day.expense)}`}
                    className="w-1/2 rounded-t bg-[#EF4444]/80"
                    style={{ height: `${Math.max(2, (day.expense / chartMax) * 100)}%` }}
                  />
                </div>
                <span className="font-body-sm text-[10px] text-on-surface-variant">{day.day}</span>
              </div>
            ))}
          </div>
        </div>
        {report.bestDay ? (
          <p className="rounded-lg border border-outline-variant bg-surface-container-low p-md font-body-sm text-body-sm text-on-surface-variant">
            💡 Penjualan terbaik terjadi pada tanggal{" "}
            <strong className="text-on-surface">{report.bestDay.day}</strong> dengan pemasukan{" "}
            <strong className="text-[#10B981]">{compactRupiah(report.bestDay.total)}</strong>.
          </p>
        ) : null}
      </section>

      <div className="grid gap-lg lg:grid-cols-2">
        <CategoryList
          title="Pemasukan per Kategori"
          rows={report.incomeByCategory}
          total={report.income}
          color="bg-[#10B981]"
        />
        <CategoryList
          title="Pengeluaran per Kategori"
          rows={report.expenseByCategory}
          total={report.expense}
          color="bg-[#EF4444]"
        />
      </div>

      <section className="card flex flex-col gap-md p-lg">
        <h2 className="font-headline-sm text-headline-sm text-primary">Utang &amp; Piutang Baru</h2>
        <div className="grid gap-md sm:grid-cols-2">
          <div className="rounded-lg border border-[#F59E0B]/25 bg-[#F59E0B]/10 p-md">
            <p className="font-label-md text-label-md text-[#F59E0B] uppercase">Piutang tercatat</p>
            <p className="font-numeric-data text-headline-sm text-on-surface">
              {rupiah(report.receivable)}
            </p>
          </div>
          <div className="rounded-lg border border-[#6366F1]/25 bg-[#6366F1]/10 p-md">
            <p className="font-label-md text-label-md text-[#6366F1] uppercase">Utang tercatat</p>
            <p className="font-numeric-data text-headline-sm text-on-surface">
              {rupiah(report.payable)}
            </p>
          </div>
        </div>
        <Link
          href="/transactions?tab=debt"
          className="font-label-md text-label-md text-primary uppercase hover:underline"
        >
          Kelola utang piutang →
        </Link>
      </section>
    </>
  );
}
