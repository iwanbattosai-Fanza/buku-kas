import {
  boolean,
  integer,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

/** Cash / bank / e-wallet accounts owned by the business. */
export const accounts = pgTable("accounts", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  kind: text("kind").notNull().default("cash"), // cash | bank | ewallet
  openingBalance: numeric("opening_balance", { precision: 14, scale: 2 })
    .notNull()
    .default("0"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/** Every cash movement: income, expense, receivable (piutang), payable (utang). */
export const transactions = pgTable("transactions", {
  id: serial("id").primaryKey(),
  occurredAt: timestamp("occurred_at").notNull().defaultNow(),
  type: text("type").notNull(), // income | expense | receivable | payable
  description: text("description").notNull(),
  category: text("category").notNull(),
  amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
  accountId: integer("account_id"),
  contact: text("contact"),
  dueDate: timestamp("due_date"),
  settled: boolean("settled").notNull().default(false),
  proofUrl: text("proof_url"),
  note: text("note"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/** Simple inventory for the Stock page. */
export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  sku: text("sku").notNull(),
  unit: text("unit").notNull().default("pcs"),
  stock: integer("stock").notNull().default(0),
  minStock: integer("min_stock").notNull().default(0),
  costPrice: numeric("cost_price", { precision: 14, scale: 2 })
    .notNull()
    .default("0"),
  sellPrice: numeric("sell_price", { precision: 14, scale: 2 })
    .notNull()
    .default("0"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/** Single-row store profile used by the sidebar / settings page. */
export const storeSettings = pgTable("store_settings", {
  id: serial("id").primaryKey(),
  storeName: text("store_name").notNull().default("Toko Maju Jaya"),
  ownerName: text("owner_name").notNull().default("Budi Santoso"),
  city: text("city").notNull().default("Bandung"),
  phone: text("phone").notNull().default("0812-0000-0000"),
  monthlyTarget: numeric("monthly_target", { precision: 14, scale: 2 })
    .notNull()
    .default("25000000"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type Account = typeof accounts.$inferSelect;
export type Transaction = typeof transactions.$inferSelect;
export type Product = typeof products.$inferSelect;
export type StoreSettings = typeof storeSettings.$inferSelect;
