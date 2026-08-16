import { sql } from "drizzle-orm";
import { db } from "@/db";
import { accounts, products, storeSettings, transactions } from "@/db/schema";

/** Deterministic pseudo-random generator so demo data is stable. */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const INCOME_ITEMS: [string, string, number, number][] = [
  ["Penjualan Produk A - Kopi Susu Botol", "Penjualan", 450_000, 2_400_000],
  ["Penjualan Retail Harian", "Penjualan", 300_000, 1_800_000],
  ["Penjualan Grosir Reseller", "Penjualan", 1_200_000, 6_500_000],
  ["DP Proyek Website Katalog", "Jasa", 1_500_000, 5_000_000],
  ["Jasa Custom Packaging", "Jasa", 250_000, 1_200_000],
  ["Komisi Marketplace", "Komisi", 120_000, 900_000],
  ["Penjualan Event Bazar", "Penjualan", 800_000, 3_400_000],
];

const EXPENSE_ITEMS: [string, string, number, number][] = [
  ["Pembayaran Listrik & Air", "Operasional", 180_000, 620_000],
  ["Belanja Bahan Baku Gula & Susu", "Bahan Baku", 400_000, 2_100_000],
  ["Gaji Karyawan Mingguan", "Gaji Karyawan", 900_000, 2_800_000],
  ["Sewa Kios Bulanan", "Sewa Tempat", 1_500_000, 2_500_000],
  ["Iklan Instagram & TikTok Ads", "Marketing", 150_000, 850_000],
  ["Bensin & Ongkir Pengiriman", "Transportasi", 60_000, 380_000],
  ["Beli Kemasan & Stiker Label", "Bahan Baku", 200_000, 950_000],
  ["Servis Mesin Kopi", "Lain-lain", 150_000, 700_000],
];

const DEBT_ITEMS: [string, string, string, number, number][] = [
  ["receivable", "Piutang Bu Rina - Katering", "Piutang Pelanggan", 800_000, 3_500_000],
  ["receivable", "Sisa Pelunasan Reseller Cimahi", "DP Belum Lunas", 500_000, 2_400_000],
  ["payable", "Utang Supplier Kopi Arabika", "Utang Supplier", 900_000, 4_200_000],
  ["payable", "Cicilan Etalase Baru", "Cicilan", 400_000, 1_600_000],
];

const CONTACTS = [
  "Bu Rina",
  "Pak Andi",
  "Reseller Cimahi",
  "CV Kopi Nusantara",
  "Toko Berkah",
  "Mbak Sari",
];

let seeding: Promise<void> | null = null;

async function runSeed() {
  const existing = await db.select({ id: storeSettings.id }).from(storeSettings).limit(1);
  if (existing.length > 0) return;

  await db.insert(storeSettings).values({
    storeName: "Toko Maju Jaya",
    ownerName: "Budi Santoso",
    city: "Bandung",
    phone: "0812-3344-5566",
    monthlyTarget: "25000000",
  });

  const insertedAccounts = await db
    .insert(accounts)
    .values([
      { name: "Kas Toko", kind: "cash", openingBalance: "3500000" },
      { name: "BCA - Operasional", kind: "bank", openingBalance: "12500000" },
      { name: "QRIS / GoPay", kind: "ewallet", openingBalance: "1750000" },
    ])
    .returning({ id: accounts.id });

  await db.insert(products).values([
    { name: "Kopi Susu Botol 250ml", sku: "KSB-250", unit: "botol", stock: 84, minStock: 24, costPrice: "9000", sellPrice: "18000" },
    { name: "Biji Kopi Arabika 1kg", sku: "BKA-1000", unit: "kg", stock: 12, minStock: 15, costPrice: "115000", sellPrice: "165000" },
    { name: "Gula Aren Cair 1L", sku: "GAC-1L", unit: "botol", stock: 30, minStock: 10, costPrice: "28000", sellPrice: "45000" },
    { name: "Cup Plastik 16oz", sku: "CUP-16", unit: "pack", stock: 6, minStock: 12, costPrice: "32000", sellPrice: "50000" },
    { name: "Susu UHT Full Cream 1L", sku: "SUS-1L", unit: "liter", stock: 48, minStock: 20, costPrice: "17000", sellPrice: "26000" },
    { name: "Stiker Label Custom", sku: "STK-CUS", unit: "roll", stock: 21, minStock: 8, costPrice: "45000", sellPrice: "72000" },
  ]);

  const rand = mulberry32(20260214);
  const accountIds = insertedAccounts.map((a) => a.id);
  const now = new Date();
  const rows: (typeof transactions.$inferInsert)[] = [];

  for (let dayOffset = 74; dayOffset >= 0; dayOffset--) {
    const perDay = rand() > 0.72 ? 0 : 1 + Math.floor(rand() * 3);
    for (let i = 0; i < perDay; i++) {
      const at = new Date(now);
      at.setDate(at.getDate() - dayOffset);
      at.setHours(8 + Math.floor(rand() * 11), Math.floor(rand() * 60), 0, 0);

      const roll = rand();
      const accountId = accountIds[Math.floor(rand() * accountIds.length)];

      if (roll < 0.55) {
        const [desc, category, min, max] = INCOME_ITEMS[Math.floor(rand() * INCOME_ITEMS.length)];
        rows.push({
          occurredAt: at,
          type: "income",
          description: desc,
          category,
          amount: String(Math.round((min + rand() * (max - min)) / 1000) * 1000),
          accountId,
          proofUrl: rand() > 0.45 ? "https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=900&q=70" : null,
          settled: true,
        });
      } else if (roll < 0.9) {
        const [desc, category, min, max] = EXPENSE_ITEMS[Math.floor(rand() * EXPENSE_ITEMS.length)];
        rows.push({
          occurredAt: at,
          type: "expense",
          description: desc,
          category,
          amount: String(Math.round((min + rand() * (max - min)) / 1000) * 1000),
          accountId,
          proofUrl: rand() > 0.6 ? "https://images.unsplash.com/photo-1554224154-26032ffc0d07?w=900&q=70" : null,
          settled: true,
        });
      } else {
        const [type, desc, category, min, max] = DEBT_ITEMS[Math.floor(rand() * DEBT_ITEMS.length)];
        const due = new Date(at);
        due.setDate(due.getDate() + 14 + Math.floor(rand() * 21));
        rows.push({
          occurredAt: at,
          type,
          description: desc,
          category,
          amount: String(Math.round((min + rand() * (max - min)) / 1000) * 1000),
          accountId,
          contact: CONTACTS[Math.floor(rand() * CONTACTS.length)],
          dueDate: due,
          settled: rand() > 0.65,
        });
      }
    }
  }

  // Guarantee the three showcase rows from the design brief exist at the top.
  const showcaseBase = new Date(now);
  showcaseBase.setHours(14, 30, 0, 0);
  rows.push(
    {
      occurredAt: showcaseBase,
      type: "income",
      description: "Penjualan Produk A",
      category: "Penjualan",
      amount: "1500000",
      accountId: accountIds[0],
      proofUrl: "https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=900&q=70",
      settled: true,
    },
    {
      occurredAt: new Date(showcaseBase.getTime() - 29 * 60 * 60 * 1000),
      type: "expense",
      description: "Pembayaran Listrik & Air",
      category: "Operasional",
      amount: "350000",
      accountId: accountIds[1],
      proofUrl: "https://images.unsplash.com/photo-1554224154-26032ffc0d07?w=900&q=70",
      settled: true,
    },
    {
      occurredAt: new Date(showcaseBase.getTime() - 46 * 60 * 60 * 1000),
      type: "income",
      description: "DP Proyek Website",
      category: "Jasa",
      amount: "5000000",
      accountId: accountIds[1],
      settled: true,
    },
  );

  for (let i = 0; i < rows.length; i += 100) {
    await db.insert(transactions).values(rows.slice(i, i + 100));
  }
}

/** Idempotent: fills the database with realistic demo data on first run. */
export async function ensureSeeded(): Promise<void> {
  if (!seeding) {
    seeding = runSeed().catch((error) => {
      seeding = null;
      console.error("[seed] failed", error);
    });
  }
  await seeding;
}

export async function tablesReady(): Promise<boolean> {
  try {
    await db.execute(sql`select 1 from store_settings limit 1`);
    return true;
  } catch {
    return false;
  }
}
