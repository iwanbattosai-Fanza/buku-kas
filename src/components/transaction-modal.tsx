"use client";

import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/icon";
import { Modal } from "@/components/modal";
import { CATEGORIES, TX_TYPES, TYPE_META, type TxType } from "@/lib/domain";
import { rupiah, toInputDateTime } from "@/lib/format";
import type { AccountOption, TxRow } from "@/lib/serialize";

type FormState = {
  type: TxType;
  description: string;
  category: string;
  amount: string;
  occurredAt: string;
  accountId: string;
  contact: string;
  dueDate: string;
  settled: boolean;
  proofUrl: string;
  note: string;
};

function emptyForm(accounts: AccountOption[]): FormState {
  return {
    type: "income",
    description: "",
    category: CATEGORIES.income[0],
    amount: "",
    occurredAt: toInputDateTime(new Date()),
    accountId: accounts[0] ? String(accounts[0].id) : "",
    contact: "",
    dueDate: "",
    settled: true,
    proofUrl: "",
    note: "",
  };
}

function digitsOnly(value: string) {
  return value.replace(/\D/g, "");
}

export function TransactionModal({
  open,
  onClose,
  onSaved,
  accounts,
  editing,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  accounts: AccountOption[];
  editing: TxRow | null;
}) {
  const [form, setForm] = useState<FormState>(() => emptyForm(accounts));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editing) {
      setForm({
        type: editing.type,
        description: editing.description,
        category: editing.category,
        amount: String(Math.round(editing.amount)),
        occurredAt: editing.occurredAtInput,
        accountId: editing.accountId ? String(editing.accountId) : "",
        contact: editing.contact ?? "",
        dueDate: editing.dueDateInput,
        settled: editing.settled,
        proofUrl: editing.proofUrl ?? "",
        note: editing.note ?? "",
      });
    } else {
      setForm(emptyForm(accounts));
    }
  }, [open, editing, accounts]);

  const isDebt = form.type === "receivable" || form.type === "payable";
  const amountNumber = Number(form.amount || 0);
  const categories = useMemo(() => CATEGORIES[form.type], [form.type]);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function changeType(type: TxType) {
    setForm((prev) => ({
      ...prev,
      type,
      category: CATEGORIES[type].includes(prev.category) ? prev.category : CATEGORIES[type][0],
      settled: type === "income" || type === "expense" ? true : prev.settled,
    }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!form.description.trim()) return setError("Deskripsi wajib diisi.");
    if (amountNumber <= 0) return setError("Nominal harus lebih dari 0.");

    setSaving(true);
    setError(null);
    try {
      const payload = {
        type: form.type,
        description: form.description.trim(),
        category: form.category,
        amount: amountNumber,
        occurredAt: form.occurredAt,
        accountId: form.accountId ? Number(form.accountId) : null,
        contact: isDebt ? form.contact.trim() || null : null,
        dueDate: isDebt && form.dueDate ? form.dueDate : null,
        settled: form.settled,
        proofUrl: form.proofUrl.trim() || null,
        note: form.note.trim() || null,
      };
      const response = await fetch(
        editing ? `/api/transactions/${editing.id}` : "/api/transactions",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? "Gagal menyimpan transaksi.");
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? "Edit Transaksi" : "Tambah Transaksi"}
      subtitle={
        editing
          ? "Perbarui detail catatan keuangan Anda."
          : "Catat pemasukan, pengeluaran, atau utang piutang."
      }
    >
      <form onSubmit={submit} className="flex flex-col gap-md p-lg">
        <div>
          <span className="field-label">Jenis Transaksi</span>
          <div className="grid grid-cols-2 gap-base sm:grid-cols-4">
            {TX_TYPES.map((type) => {
              const meta = TYPE_META[type];
              const active = form.type === type;
              return (
                <button
                  type="button"
                  key={type}
                  onClick={() => changeType(type)}
                  className={`flex items-center justify-center gap-xs rounded-lg border px-sm py-base font-label-md text-label-md uppercase transition-all ${
                    active
                      ? `${meta.tone} font-bold`
                      : "border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container"
                  }`}
                >
                  <span className={`h-2 w-2 rounded-full ${meta.dot}`} />
                  {meta.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-md sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="field-label" htmlFor="description">
              Deskripsi
            </label>
            <input
              id="description"
              className="field"
              value={form.description}
              onChange={(event) => update("description", event.target.value)}
              placeholder="Contoh: Penjualan Produk A"
            />
          </div>

          <div>
            <label className="field-label" htmlFor="amount">
              Nominal (Rp)
            </label>
            <input
              id="amount"
              inputMode="numeric"
              className="field font-numeric-data text-numeric-data"
              value={form.amount ? Number(form.amount).toLocaleString("id-ID") : ""}
              onChange={(event) => update("amount", digitsOnly(event.target.value))}
              placeholder="0"
            />
            <p className="mt-1 font-body-sm text-[12px] text-on-surface-variant">
              {amountNumber > 0 ? rupiah(amountNumber) : "Masukkan angka tanpa titik"}
            </p>
          </div>

          <div>
            <label className="field-label" htmlFor="category">
              Kategori
            </label>
            <select
              id="category"
              className="field"
              value={form.category}
              onChange={(event) => update("category", event.target.value)}
            >
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="field-label" htmlFor="occurredAt">
              Tanggal &amp; Waktu
            </label>
            <input
              id="occurredAt"
              type="datetime-local"
              className="field"
              value={form.occurredAt}
              onChange={(event) => update("occurredAt", event.target.value)}
            />
          </div>

          <div>
            <label className="field-label" htmlFor="accountId">
              Akun / Dompet
            </label>
            <select
              id="accountId"
              className="field"
              value={form.accountId}
              onChange={(event) => update("accountId", event.target.value)}
            >
              <option value="">Tanpa akun</option>
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </select>
          </div>

          {isDebt ? (
            <>
              <div>
                <label className="field-label" htmlFor="contact">
                  Nama Pihak
                </label>
                <input
                  id="contact"
                  className="field"
                  value={form.contact}
                  onChange={(event) => update("contact", event.target.value)}
                  placeholder="Contoh: Bu Rina"
                />
              </div>
              <div>
                <label className="field-label" htmlFor="dueDate">
                  Jatuh Tempo
                </label>
                <input
                  id="dueDate"
                  type="date"
                  className="field"
                  value={form.dueDate}
                  onChange={(event) => update("dueDate", event.target.value)}
                />
              </div>
              <label className="flex cursor-pointer items-center gap-sm sm:col-span-2">
                <input
                  type="checkbox"
                  checked={form.settled}
                  onChange={(event) => update("settled", event.target.checked)}
                  className="h-4 w-4 rounded border-outline-variant accent-[#10B981]"
                />
                <span className="font-body-sm text-body-sm text-on-surface">
                  Tandai sudah lunas
                </span>
              </label>
            </>
          ) : null}

          <div className="sm:col-span-2">
            <label className="field-label" htmlFor="proofUrl">
              URL Bukti (opsional)
            </label>
            <input
              id="proofUrl"
              className="field"
              value={form.proofUrl}
              onChange={(event) => update("proofUrl", event.target.value)}
              placeholder="https://... foto nota / struk"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="field-label" htmlFor="note">
              Catatan (opsional)
            </label>
            <textarea
              id="note"
              rows={2}
              className="field resize-none"
              value={form.note}
              onChange={(event) => update("note", event.target.value)}
              placeholder="Detail tambahan..."
            />
          </div>
        </div>

        {error ? (
          <p className="flex items-center gap-xs rounded-lg border border-[#EF4444]/30 bg-[#EF4444]/10 px-sm py-base font-body-sm text-body-sm text-[#EF4444]">
            <Icon name="warning" size={16} />
            {error}
          </p>
        ) : null}

        <div className="flex flex-col-reverse gap-sm sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="btn-ghost">
            Batal
          </button>
          <button type="submit" disabled={saving} className="btn-primary">
            <Icon name={saving ? "refresh" : "check"} size={18} />
            {saving ? "Menyimpan..." : editing ? "Simpan Perubahan" : "Simpan Transaksi"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
