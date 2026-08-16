import { TransactionsClient } from "@/components/transactions-client";
import { ALL_CATEGORIES } from "@/lib/domain";
import { listAccounts, listTransactions, PER_PAGE } from "@/lib/queries";
import { toTxRow } from "@/lib/serialize";

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;

function single(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const tab = single(params.tab) || "all";
  const q = single(params.q);
  const category = single(params.category);
  const account = single(params.account);
  const from = single(params.from);
  const to = single(params.to);
  const page = Math.max(1, Number(single(params.page) || 1) || 1);

  const [result, accountRows] = await Promise.all([
    listTransactions({
      tab,
      q,
      category,
      accountId: account ? Number(account) : null,
      from,
      to,
      page,
    }),
    listAccounts(),
  ]);

  const rows = result.rows.map((row) => toTxRow(row, result.accountMap));

  return (
    <TransactionsClient
      rows={rows}
      accounts={accountRows.map((a) => ({ id: a.id, name: a.name }))}
      categories={ALL_CATEGORIES}
      filters={{ tab, q, category, account, from, to }}
      page={result.page}
      pageCount={result.pageCount}
      total={result.total}
      perPage={PER_PAGE}
      totals={result.totals}
      openNew={single(params.new) === "1"}
    />
  );
}
