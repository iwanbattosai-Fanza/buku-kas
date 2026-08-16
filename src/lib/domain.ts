export const TX_TYPES = ["income", "expense", "receivable", "payable"] as const;
export type TxType = (typeof TX_TYPES)[number];

export const TYPE_META: Record<
  TxType,
  { label: string; short: string; sign: "+" | "-"; tone: string; dot: string }
> = {
  income: {
    label: "Pemasukan",
    short: "Masuk",
    sign: "+",
    tone: "text-[#10B981] border-[#10B981]/25 bg-[#10B981]/10",
    dot: "bg-[#10B981]",
  },
  expense: {
    label: "Pengeluaran",
    short: "Keluar",
    sign: "-",
    tone: "text-[#EF4444] border-[#EF4444]/25 bg-[#EF4444]/10",
    dot: "bg-[#EF4444]",
  },
  receivable: {
    label: "Piutang",
    short: "Piutang",
    sign: "+",
    tone: "text-[#F59E0B] border-[#F59E0B]/25 bg-[#F59E0B]/10",
    dot: "bg-[#F59E0B]",
  },
  payable: {
    label: "Utang",
    short: "Utang",
    sign: "-",
    tone: "text-[#6366F1] border-[#6366F1]/25 bg-[#6366F1]/10",
    dot: "bg-[#6366F1]",
  },
};

export const CATEGORIES: Record<TxType, string[]> = {
  income: ["Penjualan", "Jasa", "Komisi", "Pendapatan Lain"],
  expense: [
    "Operasional",
    "Bahan Baku",
    "Gaji Karyawan",
    "Sewa Tempat",
    "Marketing",
    "Transportasi",
    "Lain-lain",
  ],
  receivable: ["Piutang Pelanggan", "DP Belum Lunas"],
  payable: ["Utang Supplier", "Cicilan", "Pinjaman"],
};

export const ALL_CATEGORIES = Array.from(
  new Set(Object.values(CATEGORIES).flat()),
);

export function isTxType(value: unknown): value is TxType {
  return typeof value === "string" && (TX_TYPES as readonly string[]).includes(value);
}

export const TABS: { key: string; label: string; types: TxType[] }[] = [
  { key: "all", label: "Semua", types: [...TX_TYPES] },
  { key: "income", label: "Pemasukan", types: ["income"] },
  { key: "expense", label: "Pengeluaran", types: ["expense"] },
  { key: "debt", label: "Utang/Piutang", types: ["receivable", "payable"] },
];

/** income & receivable increase the books, expense & payable decrease them. */
export function signedAmount(type: string, amount: number): number {
  return type === "income" || type === "receivable" ? amount : -amount;
}

/** Only settled/real cash movements affect the cash balance. */
export function affectsCash(type: string): boolean {
  return type === "income" || type === "expense";
}
