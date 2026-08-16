import type { Transaction } from "@/db/schema";
import type { TxType } from "@/lib/domain";
import { formatDate, formatTime, toInputDate, toInputDateTime, toNumber } from "@/lib/format";

/** Plain, hydration-safe shape passed from server components to client islands. */
export type TxRow = {
  id: number;
  type: TxType;
  description: string;
  category: string;
  amount: number;
  accountId: number | null;
  accountName: string | null;
  contact: string | null;
  settled: boolean;
  proofUrl: string | null;
  note: string | null;
  dateLabel: string;
  timeLabel: string;
  dueLabel: string | null;
  occurredAtInput: string;
  dueDateInput: string;
};

export function toTxRow(tx: Transaction, accountMap: Record<number, string>): TxRow {
  return {
    id: tx.id,
    type: tx.type as TxType,
    description: tx.description,
    category: tx.category,
    amount: toNumber(tx.amount),
    accountId: tx.accountId,
    accountName: tx.accountId ? (accountMap[tx.accountId] ?? null) : null,
    contact: tx.contact,
    settled: tx.settled,
    proofUrl: tx.proofUrl,
    note: tx.note,
    dateLabel: formatDate(tx.occurredAt),
    timeLabel: formatTime(tx.occurredAt),
    dueLabel: tx.dueDate ? formatDate(tx.dueDate) : null,
    occurredAtInput: toInputDateTime(tx.occurredAt),
    dueDateInput: tx.dueDate ? toInputDate(tx.dueDate) : "",
  };
}

export type AccountOption = { id: number; name: string };
