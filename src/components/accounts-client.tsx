"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon, type IconName } from "@/components/icon";
import { Modal } from "@/components/modal";
import { rupiah } from "@/lib/format";

export type AccountRow = {
  id: number;
  name: string;
  kind: string;
  openingBalance: number;
  income: number;
  expense: number;
  items: number;
  balance: number;
};

const KIND_META: Record<string, { label: string; icon: IconName; accent: string }> = {
  cash: { label: "Kas Tunai", icon: "wallet", accent: "text-[#10B981]" },
  bank: { label: "Rekening Bank", icon: "bank", accent: "text-primary" },
  ewallet: { label: "E-Wallet / QRIS", icon: "receipt", accent: "text-[#6366F1]" },
};

export function AccountsClient({ accounts }: { accounts: AccountRow[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", kind: "cash", openingBalance: "0" });

  const totalBalance = accounts.reduce((sum, account) => sum + account.balance, 0);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!form.name.trim()) return setError("Nama akun wajib diisi.");
    setBusy(true);
    setError(null);
    const response = await fetch("/api/accounts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.name.trim(),
        kind: form.kind,
        openingBalance: Number(form.openingBalance || 0),
      }),
    });
    setBusy(false);
    if (!response.ok) return setError("Gagal menyimpan akun.");
    setForm({ name: "", kind: "cash", openingBalance: "0" });
    setOpen(false);
    router.refresh();
  }

  async function remove(account: AccountRow) {
    setBusy(true);
    await fetch(`/api/accounts/${account.id}`, { method: "DELETE" });
    setBusy(false);
    router.refresh();
  }

  return (
    <>
      <div className="flex flex-col items-start justify-between gap-md sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display-lg-mobile text-display-lg-mobile text-primary md:font-display-lg md:text-display-lg">
            Akun &amp; Dompet
          </h1>
          <p className="mt-xs font-body-md text-body-md text-on-surface-variant">
            Saldo tiap kas, rekening, dan e-wallet usaha Anda.
          </p>
        </div>
        <button onClick={() => setOpen(true)} className="btn-primary w-full justify-center sm:w-auto">
          <Icon name="plus" size={18} />
          Tambah Akun
        </button>
      </div>

      <div className="card flex flex-col gap-xs bg-primary-container p-lg text-white">
        <span className="font-label-md text-label-md uppercase opacity-80">Total Saldo</span>
        <span className="font-numeric-data text-display-lg-mobile">{rupiah(totalBalance)}</span>
        <span className="font-body-sm text-body-sm opacity-80">
          Dari {accounts.length} akun aktif
        </span>
      </div>

      <div className="grid gap-md md:grid-cols-2 xl:grid-cols-3">
        {accounts.map((account) => {
          const meta = KIND_META[account.kind] ?? KIND_META.cash;
          return (
            <div key={account.id} className="card flex flex-col gap-sm p-lg">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-sm">
                  <span
                    className={`grid h-10 w-10 place-items-center rounded-lg bg-surface-container ${meta.accent}`}
                  >
                    <Icon name={meta.icon} size={20} />
                  </span>
                  <div>
                    <p className="font-numeric-data text-numeric-data text-on-surface">
                      {account.name}
                    </p>
                    <p className="font-label-md text-label-md text-on-surface-variant uppercase">
                      {meta.label}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => remove(account)}
                  disabled={busy}
                  className="icon-btn hover:text-[#EF4444]"
                  title="Hapus akun"
                >
                  <Icon name="trash" size={16} />
                </button>
              </div>

              <p className="font-numeric-data text-headline-md text-primary">
                {rupiah(account.balance)}
              </p>

              <div className="grid grid-cols-2 gap-sm border-t border-outline-variant pt-sm font-body-sm text-[12px]">
                <div>
                  <p className="text-on-surface-variant">Masuk</p>
                  <p className="font-numeric-data text-[#10B981]">{rupiah(account.income)}</p>
                </div>
                <div>
                  <p className="text-on-surface-variant">Keluar</p>
                  <p className="font-numeric-data text-[#EF4444]">{rupiah(account.expense)}</p>
                </div>
              </div>
              <p className="font-body-sm text-[12px] text-on-surface-variant">
                Saldo awal {rupiah(account.openingBalance)} · {account.items} transaksi
              </p>
            </div>
          );
        })}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Tambah Akun"
        subtitle="Pisahkan kas tunai, rekening bank, dan e-wallet."
        width="max-w-lg"
      >
        <form onSubmit={save} className="flex flex-col gap-md p-lg">
          <div>
            <label className="field-label" htmlFor="a-name">
              Nama Akun
            </label>
            <input
              id="a-name"
              className="field"
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              placeholder="BCA - Operasional"
            />
          </div>
          <div>
            <label className="field-label" htmlFor="a-kind">
              Jenis
            </label>
            <select
              id="a-kind"
              className="field"
              value={form.kind}
              onChange={(event) => setForm({ ...form, kind: event.target.value })}
            >
              <option value="cash">Kas Tunai</option>
              <option value="bank">Rekening Bank</option>
              <option value="ewallet">E-Wallet / QRIS</option>
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="a-opening">
              Saldo Awal (Rp)
            </label>
            <input
              id="a-opening"
              type="number"
              className="field"
              value={form.openingBalance}
              onChange={(event) => setForm({ ...form, openingBalance: event.target.value })}
            />
          </div>
          {error ? <p className="font-body-sm text-body-sm text-[#EF4444]">{error}</p> : null}
          <div className="flex justify-end gap-sm">
            <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>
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
