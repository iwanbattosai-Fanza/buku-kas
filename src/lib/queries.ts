import { and, asc, count, desc, eq, gte, ilike, inArray, lte, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { accounts, products, storeSettings, transactions, type Transaction } from "@/db/schema";
import { ensureSeeded } from "@/db/seed";
import type { ShellAlert } from "@/components/app-shell";
import { TABS, type TxType } from "@/lib/domain";
import { toNumber } from "@/lib/format";

export const PER_PAGE = 8;

const FALLBACK_STORE = {
  id: 0,
  storeName: "Toko Maju Jaya",
  ownerName: "Budi Santoso",
  city: "Bandung",
  phone: "0812-3344-5566",
  monthlyTarget: "25000000",
};

async function ready(): Promise<boolean> {
  try {
    await ensureSeeded();
    return true;
  } catch {
    return false;
  }
}

export async function getStore() {
  try {
    await ready();
    const rows = await db.select().from(storeSettings).orderBy(asc(storeSettings.id)).limit(1);
    return rows[0] ?? FALLBACK_STORE;
  } catch {
    return FALLBACK_STORE;
  }
}

export async function getAlerts(): Promise<ShellAlert[]> {
  try {
    await ready();
    const alerts: ShellAlert[] = [];
    const lowStock = await db
      .select()
      .from(products)
      .where(sql`${products.stock} <= ${products.minStock}`)
      .limit(4);
    for (const item of lowStock) {
      alerts.push({
        tone: "warn",
        title: `Stok menipis: ${item.name}`,
        detail: `Sisa ${item.stock} ${item.unit} (minimum ${item.minStock})`,
      });
    }

    const soon = new Date();
    soon.setDate(soon.getDate() + 7);
    const dues = await db
      .select()
      .from(transactions)
      .where(
        and(
          inArray(transactions.type, ["receivable", "payable"]),
          eq(transactions.settled, false),
          lte(transactions.dueDate, soon),
        ),
      )
      .orderBy(asc(transactions.dueDate))
      .limit(4);
    for (const item of dues) {
      alerts.push({
        tone: "info",
        title: `${item.type === "receivable" ? "Piutang" : "Utang"} jatuh tempo`,
        detail: `${item.contact ?? item.description} · Rp ${Math.round(toNumber(item.amount)).toLocaleString("id-ID")}`,
      });
    }
    return alerts;
  } catch {
    return [];
  }
}

export type TxFilters = {
  tab: string;
  q: string;
  category: string;
  accountId: number | null;
  from: string;
  to: string;
  page: number;
};

export type TxListResult = {
  rows: Transaction[];
  total: number;
  page: number;
  pageCount: number;
  totals: Record<TxType, number>;
  accountMap: Record<number, string>;
};

const EMPTY_TOTALS: Record<TxType, number> = {
  income: 0,
  expense: 0,
  receivable: 0,
  payable: 0,
};

export async function listTransactions(filters: TxFilters): Promise<TxListResult> {
  const empty: TxListResult = {
    rows: [],
    total: 0,
    page: 1,
    pageCount: 1,
    totals: { ...EMPTY_TOTALS },
    accountMap: {},
  };
  try {
    await ready();
    const tab = TABS.find((t) => t.key === filters.tab) ?? TABS[0];
    const conditions: SQL[] = [];

    if (tab.types.length < 4) conditions.push(inArray(transactions.type, tab.types));
    if (filters.q) {
      const like = `%${filters.q}%`;
      const search = or(
        ilike(transactions.description, like),
        ilike(transactions.category, like),
        ilike(transactions.contact, like),
      );
      if (search) conditions.push(search);
    }
    if (filters.category) conditions.push(eq(transactions.category, filters.category));
    if (filters.accountId) conditions.push(eq(transactions.accountId, filters.accountId));
    if (filters.from) conditions.push(gte(transactions.occurredAt, new Date(`${filters.from}T00:00:00`)));
    if (filters.to) conditions.push(lte(transactions.occurredAt, new Date(`${filters.to}T23:59:59`)));

    const where = conditions.length ? and(...conditions) : undefined;

    const [totalRow] = await db.select({ value: count() }).from(transactions).where(where);
    const total = Number(totalRow?.value ?? 0);
    const pageCount = Math.max(1, Math.ceil(total / PER_PAGE));
    const page = Math.min(Math.max(1, filters.page), pageCount);

    const rows = await db
      .select()
      .from(transactions)
      .where(where)
      .orderBy(desc(transactions.occurredAt), desc(transactions.id))
      .limit(PER_PAGE)
      .offset((page - 1) * PER_PAGE);

    const sums = await db
      .select({ type: transactions.type, total: sql<string>`coalesce(sum(${transactions.amount}), 0)` })
      .from(transactions)
      .where(where)
      .groupBy(transactions.type);

    const totals = { ...EMPTY_TOTALS };
    for (const row of sums) {
      totals[row.type as TxType] = toNumber(row.total);
    }

    const accountRows = await db.select().from(accounts);
    const accountMap: Record<number, string> = {};
    for (const account of accountRows) accountMap[account.id] = account.name;

    return { rows, total, page, pageCount, totals, accountMap };
  } catch (error) {
    console.error("[listTransactions]", error);
    return empty;
  }
}

export async function listAccounts() {
  try {
    await ready();
    return await db.select().from(accounts).orderBy(asc(accounts.id));
  } catch {
    return [];
  }
}

export async function listAccountsWithBalance() {
  try {
    await ready();
    const accountRows = await db.select().from(accounts).orderBy(asc(accounts.id));
    const agg = await db
      .select({
        accountId: transactions.accountId,
        type: transactions.type,
        total: sql<string>`coalesce(sum(${transactions.amount}), 0)`,
        items: count(),
      })
      .from(transactions)
      .groupBy(transactions.accountId, transactions.type);

    return accountRows.map((account) => {
      const rows = agg.filter((row) => row.accountId === account.id);
      const income = toNumber(rows.find((r) => r.type === "income")?.total);
      const expense = toNumber(rows.find((r) => r.type === "expense")?.total);
      const items = rows.reduce((sum, row) => sum + Number(row.items ?? 0), 0);
      return {
        ...account,
        income,
        expense,
        items,
        balance: toNumber(account.openingBalance) + income - expense,
      };
    });
  } catch {
    return [];
  }
}

export async function listProducts() {
  try {
    await ready();
    return await db.select().from(products).orderBy(asc(products.name));
  } catch {
    return [];
  }
}

export type DashboardData = {
  balance: number;
  monthIncome: number;
  monthExpense: number;
  prevMonthIncome: number;
  prevMonthExpense: number;
  openReceivable: number;
  openPayable: number;
  target: number;
  series: { label: string; income: number; expense: number }[];
  topCategories: { category: string; total: number }[];
  recent: Transaction[];
  lowStock: { name: string; stock: number; minStock: number; unit: string }[];
};

export async function getDashboard(target: number): Promise<DashboardData> {
  const base: DashboardData = {
    balance: 0,
    monthIncome: 0,
    monthExpense: 0,
    prevMonthIncome: 0,
    prevMonthExpense: 0,
    openReceivable: 0,
    openPayable: 0,
    target,
    series: [],
    topCategories: [],
    recent: [],
    lowStock: [],
  };
  try {
    await ready();
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const prevStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);

    const accountRows = await db.select().from(accounts);
    const opening = accountRows.reduce((sum, a) => sum + toNumber(a.openingBalance), 0);

    const all = await db.select().from(transactions).orderBy(desc(transactions.occurredAt));

    let balance = opening;
    let monthIncome = 0;
    let monthExpense = 0;
    let prevMonthIncome = 0;
    let prevMonthExpense = 0;
    let openReceivable = 0;
    let openPayable = 0;
    const categoryTotals = new Map<string, number>();

    for (const tx of all) {
      const amount = toNumber(tx.amount);
      const at = new Date(tx.occurredAt);
      if (tx.type === "income") balance += amount;
      if (tx.type === "expense") balance -= amount;
      if (tx.type === "receivable" && !tx.settled) openReceivable += amount;
      if (tx.type === "payable" && !tx.settled) openPayable += amount;

      if (at >= monthStart) {
        if (tx.type === "income") monthIncome += amount;
        if (tx.type === "expense") {
          monthExpense += amount;
          categoryTotals.set(tx.category, (categoryTotals.get(tx.category) ?? 0) + amount);
        }
      } else if (at >= prevStart) {
        if (tx.type === "income") prevMonthIncome += amount;
        if (tx.type === "expense") prevMonthExpense += amount;
      }
    }

    const series: { label: string; income: number; expense: number }[] = [];
    for (let i = 13; i >= 0; i--) {
      const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const next = new Date(day.getTime() + 24 * 60 * 60 * 1000);
      let income = 0;
      let expense = 0;
      for (const tx of all) {
        const at = new Date(tx.occurredAt);
        if (at >= day && at < next) {
          if (tx.type === "income") income += toNumber(tx.amount);
          if (tx.type === "expense") expense += toNumber(tx.amount);
        }
      }
      series.push({ label: `${day.getDate()}/${day.getMonth() + 1}`, income, expense });
    }

    const lowStockRows = await db
      .select()
      .from(products)
      .where(sql`${products.stock} <= ${products.minStock}`)
      .limit(5);

    return {
      balance,
      monthIncome,
      monthExpense,
      prevMonthIncome,
      prevMonthExpense,
      openReceivable,
      openPayable,
      target,
      series,
      topCategories: [...categoryTotals.entries()]
        .map(([category, total]) => ({ category, total }))
        .sort((a, b) => b.total - a.total)
        .slice(0, 5),
      recent: all.slice(0, 6),
      lowStock: lowStockRows.map((p) => ({
        name: p.name,
        stock: p.stock,
        minStock: p.minStock,
        unit: p.unit,
      })),
    };
  } catch (error) {
    console.error("[getDashboard]", error);
    return base;
  }
}

export type ReportData = {
  income: number;
  expense: number;
  receivable: number;
  payable: number;
  incomeByCategory: { category: string; total: number }[];
  expenseByCategory: { category: string; total: number }[];
  daily: { day: number; income: number; expense: number }[];
  transactionCount: number;
  bestDay: { day: number; total: number } | null;
};

export async function getReport(year: number, month: number): Promise<ReportData> {
  const start = new Date(year, month, 1);
  const end = new Date(year, month + 1, 1);
  const empty: ReportData = {
    income: 0,
    expense: 0,
    receivable: 0,
    payable: 0,
    incomeByCategory: [],
    expenseByCategory: [],
    daily: [],
    transactionCount: 0,
    bestDay: null,
  };
  try {
    await ready();
    const rows = await db
      .select()
      .from(transactions)
      .where(and(gte(transactions.occurredAt, start), lte(transactions.occurredAt, end)));

    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daily = Array.from({ length: daysInMonth }, (_, index) => ({
      day: index + 1,
      income: 0,
      expense: 0,
    }));
    const incomeCat = new Map<string, number>();
    const expenseCat = new Map<string, number>();
    let income = 0;
    let expense = 0;
    let receivable = 0;
    let payable = 0;

    for (const tx of rows) {
      const amount = toNumber(tx.amount);
      const at = new Date(tx.occurredAt);
      const bucket = daily[at.getDate() - 1];
      if (tx.type === "income") {
        income += amount;
        incomeCat.set(tx.category, (incomeCat.get(tx.category) ?? 0) + amount);
        if (bucket) bucket.income += amount;
      } else if (tx.type === "expense") {
        expense += amount;
        expenseCat.set(tx.category, (expenseCat.get(tx.category) ?? 0) + amount);
        if (bucket) bucket.expense += amount;
      } else if (tx.type === "receivable") {
        receivable += amount;
      } else {
        payable += amount;
      }
    }

    const best = daily.reduce(
      (acc, cur) => (cur.income > (acc?.total ?? -1) ? { day: cur.day, total: cur.income } : acc),
      null as { day: number; total: number } | null,
    );

    const toSorted = (map: Map<string, number>) =>
      [...map.entries()]
        .map(([category, total]) => ({ category, total }))
        .sort((a, b) => b.total - a.total);

    return {
      income,
      expense,
      receivable,
      payable,
      incomeByCategory: toSorted(incomeCat),
      expenseByCategory: toSorted(expenseCat),
      daily,
      transactionCount: rows.length,
      bestDay: best && best.total > 0 ? best : null,
    };
  } catch (error) {
    console.error("[getReport]", error);
    return empty;
  }
}
