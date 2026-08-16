"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icon";
import { Modal } from "@/components/modal";
import { rupiah } from "@/lib/format";

export type ProductRow = {
  id: number;
  name: string;
  sku: string;
  unit: string;
  stock: number;
  minStock: number;
  costPrice: number;
  sellPrice: number;
};

type FormState = {
  name: string;
  sku: string;
  unit: string;
  stock: string;
  minStock: string;
  costPrice: string;
  sellPrice: string;
};

const EMPTY: FormState = {
  name: "",
  sku: "",
  unit: "pcs",
  stock: "0",
  minStock: "0",
  costPrice: "0",
  sellPrice: "0",
};

export function StockClient({ products }: { products: ProductRow[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ProductRow | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setForm(
      editing
        ? {
            name: editing.name,
            sku: editing.sku,
            unit: editing.unit,
            stock: String(editing.stock),
            minStock: String(editing.minStock),
            costPrice: String(Math.round(editing.costPrice)),
            sellPrice: String(Math.round(editing.sellPrice)),
          }
        : EMPTY,
    );
  }, [open, editing]);

  const filtered = products.filter((product) =>
    `${product.name} ${product.sku}`.toLowerCase().includes(query.toLowerCase()),
  );
  const totalValue = products.reduce((sum, p) => sum + p.stock * p.costPrice, 0);
  const lowCount = products.filter((p) => p.stock <= p.minStock).length;

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!form.name.trim()) return setError("Nama produk wajib diisi.");
    setBusy(true);
    setError(null);
    const payload = {
      name: form.name.trim(),
      sku: form.sku.trim() || form.name.trim().slice(0, 6).toUpperCase(),
      unit: form.unit.trim() || "pcs",
      stock: Number(form.stock || 0),
      minStock: Number(form.minStock || 0),
      costPrice: Number(form.costPrice || 0),
      sellPrice: Number(form.sellPrice || 0),
    };
    const response = await fetch(editing ? `/api/products/${editing.id}` : "/api/products", {
      method: editing ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setBusy(false);
    if (!response.ok) {
      setError("Gagal menyimpan produk.");
      return;
    }
    setOpen(false);
    setEditing(null);
    router.refresh();
  }

  async function adjust(product: ProductRow, delta: number) {
    if (product.stock + delta < 0) return;
    setBusy(true);
    await fetch(`/api/products/${product.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ adjust: delta }),
    });
    setBusy(false);
    router.refresh();
  }

  async function remove(product: ProductRow) {
    setBusy(true);
    await fetch(`/api/products/${product.id}`, { method: "DELETE" });
    setBusy(false);
    router.refresh();
  }

  return (
    <>
      <div className="flex flex-col items-start justify-between gap-md sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display-lg-mobile text-display-lg-mobile text-primary md:font-display-lg md:text-display-lg">
            Stok Barang
          </h1>
          <p className="mt-xs font-body-md text-body-md text-on-surface-variant">
            Pantau persediaan dan nilai inventori usaha Anda.
          </p>
        </div>
        <button
          onClick={() => {
            setEditing(null);
            setOpen(true);
          }}
          className="btn-primary w-full justify-center sm:w-auto"
        >
          <Icon name="plus" size={18} />
          Tambah Produk
        </button>
      </div>

      <div className="grid gap-md sm:grid-cols-3">
        <div className="card p-md">
          <p className="font-label-md text-label-md text-on-surface-variant uppercase">
            Jenis Produk
          </p>
          <p className="mt-xs font-numeric-data text-headline-sm text-primary">
            {products.length}
          </p>
        </div>
        <div className="card p-md">
          <p className="font-label-md text-label-md text-on-surface-variant uppercase">
            Nilai Inventori
          </p>
          <p className="mt-xs font-numeric-data text-headline-sm text-[#10B981]">
            {rupiah(totalValue)}
          </p>
        </div>
        <div className="card p-md">
          <p className="font-label-md text-label-md text-on-surface-variant uppercase">
            Perlu Restock
          </p>
          <p className="mt-xs font-numeric-data text-headline-sm text-[#F59E0B]">{lowCount}</p>
        </div>
      </div>

      <div className="relative max-w-sm">
        <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-outline">
          <Icon name="search" size={18} />
        </span>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Cari produk atau SKU..."
          className="field pl-xl"
        />
      </div>

      <div className="card overflow-hidden">
        <div className="hidden grid-cols-[2fr_1fr_1fr_1fr_auto] gap-sm border-b border-outline-variant bg-surface-container-low p-md font-label-md text-label-md text-on-surface-variant uppercase md:grid">
          <div>Produk</div>
          <div>Stok</div>
          <div className="text-right">Harga Modal</div>
          <div className="text-right">Harga Jual</div>
          <div className="w-32 text-center">Aksi</div>
        </div>
        {filtered.length === 0 ? (
          <p className="px-md py-xl text-center font-body-sm text-body-sm text-on-surface-variant">
            Tidak ada produk yang cocok.
          </p>
        ) : (
          filtered.map((product) => {
            const low = product.stock <= product.minStock;
            return (
              <div
                key={product.id}
                className="grid grid-cols-1 items-center gap-sm border-b border-outline-variant p-md last:border-b-0 hover:bg-surface-container-low/60 md:grid-cols-[2fr_1fr_1fr_1fr_auto]"
              >
                <div className="min-w-0">
                  <p className="truncate font-numeric-data text-numeric-data text-on-surface">
                    {product.name}
                  </p>
                  <p className="font-body-sm text-[12px] text-on-surface-variant">
                    SKU {product.sku} · min. {product.minStock} {product.unit}
                  </p>
                </div>
                <div className="flex items-center gap-xs">
                  <span
                    className={`inline-flex items-center rounded-full border px-2 py-0.5 font-label-md text-[11px] ${
                      low
                        ? "border-[#F59E0B]/30 bg-[#F59E0B]/10 text-[#F59E0B]"
                        : "border-[#10B981]/25 bg-[#10B981]/10 text-[#10B981]"
                    }`}
                  >
                    {product.stock} {product.unit}
                  </span>
                  {low ? <Icon name="warning" size={15} className="text-[#F59E0B]" /> : null}
                </div>
                <div className="font-numeric-data text-body-sm text-on-surface-variant md:text-right">
                  {rupiah(product.costPrice)}
                </div>
                <div className="font-numeric-data text-numeric-data text-on-surface md:text-right">
                  {rupiah(product.sellPrice)}
                </div>
                <div className="flex w-32 items-center justify-start gap-xs md:justify-center">
                  <button
                    disabled={busy}
                    onClick={() => adjust(product, -1)}
                    className="icon-btn border border-outline-variant"
                    title="Kurangi stok"
                  >
                    <Icon name="minus" size={16} />
                  </button>
                  <button
                    disabled={busy}
                    onClick={() => adjust(product, 1)}
                    className="icon-btn border border-outline-variant"
                    title="Tambah stok"
                  >
                    <Icon name="plus" size={16} />
                  </button>
                  <button
                    onClick={() => {
                      setEditing(product);
                      setOpen(true);
                    }}
                    className="icon-btn"
                    title="Edit produk"
                  >
                    <Icon name="pencil" size={16} />
                  </button>
                  <button
                    onClick={() => remove(product)}
                    className="icon-btn hover:text-[#EF4444]"
                    title="Hapus produk"
                  >
                    <Icon name="trash" size={16} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      <Modal
        open={open}
        onClose={() => {
          setOpen(false);
          setEditing(null);
        }}
        title={editing ? "Edit Produk" : "Tambah Produk"}
        subtitle="Data ini dipakai untuk peringatan stok menipis."
        width="max-w-xl"
      >
        <form onSubmit={save} className="grid gap-md p-lg sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="field-label" htmlFor="p-name">
              Nama Produk
            </label>
            <input
              id="p-name"
              className="field"
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              placeholder="Kopi Susu Botol 250ml"
            />
          </div>
          <div>
            <label className="field-label" htmlFor="p-sku">
              SKU
            </label>
            <input
              id="p-sku"
              className="field"
              value={form.sku}
              onChange={(event) => setForm({ ...form, sku: event.target.value })}
              placeholder="KSB-250"
            />
          </div>
          <div>
            <label className="field-label" htmlFor="p-unit">
              Satuan
            </label>
            <input
              id="p-unit"
              className="field"
              value={form.unit}
              onChange={(event) => setForm({ ...form, unit: event.target.value })}
              placeholder="pcs"
            />
          </div>
          <div>
            <label className="field-label" htmlFor="p-stock">
              Stok Saat Ini
            </label>
            <input
              id="p-stock"
              type="number"
              className="field"
              value={form.stock}
              onChange={(event) => setForm({ ...form, stock: event.target.value })}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="p-min">
              Stok Minimum
            </label>
            <input
              id="p-min"
              type="number"
              className="field"
              value={form.minStock}
              onChange={(event) => setForm({ ...form, minStock: event.target.value })}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="p-cost">
              Harga Modal
            </label>
            <input
              id="p-cost"
              type="number"
              className="field"
              value={form.costPrice}
              onChange={(event) => setForm({ ...form, costPrice: event.target.value })}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="p-sell">
              Harga Jual
            </label>
            <input
              id="p-sell"
              type="number"
              className="field"
              value={form.sellPrice}
              onChange={(event) => setForm({ ...form, sellPrice: event.target.value })}
            />
          </div>
          {error ? (
            <p className="font-body-sm text-body-sm text-[#EF4444] sm:col-span-2">{error}</p>
          ) : null}
          <div className="flex justify-end gap-sm sm:col-span-2">
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                setOpen(false);
                setEditing(null);
              }}
            >
              Batal
            </button>
            <button type="submit" disabled={busy} className="btn-primary">
              <Icon name="check" size={18} />
              Simpan
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
