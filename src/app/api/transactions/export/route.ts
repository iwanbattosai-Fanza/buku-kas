import { listTransactions, PER_PAGE } from "@/lib/queries";
import { formatDate, formatTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const base = {
    tab: url.searchParams.get("tab") ?? "all",
    q: url.searchParams.get("q") ?? "",
    category: url.searchParams.get("category") ?? "",
    accountId: url.searchParams.get("account") ? Number(url.searchParams.get("account")) : null,
    from: url.searchParams.get("from") ?? "",
    to: url.searchParams.get("to") ?? "",
  };

  const first = await listTransactions({ ...base, page: 1 });
  const pages = Math.max(1, Math.ceil(first.total / PER_PAGE));
  const rows = [...first.rows];
  for (let page = 2; page <= pages; page++) {
    const next = await listTransactions({ ...base, page });
    rows.push(...next.rows);
  }

  const header = [
    "Tanggal",
    "Waktu",
    "Jenis",
    "Deskripsi",
    "Kategori",
    "Akun",
    "Nominal",
    "Status",
  ];
  const escape = (value: string) => `"${value.replace(/"/g, '""')}"`;
  const lines = [header.join(",")];
  for (const row of rows) {
    lines.push(
      [
        escape(formatDate(row.occurredAt)),
        escape(formatTime(row.occurredAt)),
        escape(row.type),
        escape(row.description),
        escape(row.category),
        escape(row.accountId ? (first.accountMap[row.accountId] ?? "") : ""),
        escape(String(Math.round(Number(row.amount)))),
        escape(row.settled ? "lunas" : "belum"),
      ].join(","),
    );
  }

  return new Response(`\uFEFF${lines.join("\n")}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="transaksi-cashbook.csv"`,
    },
  });
}
