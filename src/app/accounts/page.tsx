import { AccountsClient } from "@/components/accounts-client";
import { toNumber } from "@/lib/format";
import { listAccountsWithBalance } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function AccountsPage() {
  const accounts = await listAccountsWithBalance();
  return (
    <AccountsClient
      accounts={accounts.map((account) => ({
        id: account.id,
        name: account.name,
        kind: account.kind,
        openingBalance: toNumber(account.openingBalance),
        income: account.income,
        expense: account.expense,
        items: account.items,
        balance: account.balance,
      }))}
    />
  );
}
