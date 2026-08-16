"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icon";
import { Modal } from "@/components/modal";
import { TransactionModal } from "@/components/transaction-modal";
import { TABS, TYPE_META } from "@/lib/domain";
import { rupiah, signedRupiah } from "@/lib/format";
import type { AccountOption, TxRow } from "@/lib/serialize";

type Filters = {
  tab: string;
  q: string;
  category: string;
  account: string;
  from: string;
  to: string;
};

export function TransactionsClient({
  rows,
  accounts,
  categories,
  filters,
  page,
  pageCount,
  total,
  perPage,
  totals,
  openNew,
}: {
  rows: TxRow[];
  accounts: AccountOption[];
  categories: string[];
  filters: Filters;
  page: number;
  pageCount: number;
  total: number;
  perPage: number;
  totals: { income: number; expense: number; receivable: number; payable: number };
  openNew: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [modalOpen, setModalOpen] = useState(openNew);
  const [editing, setEditing] = useState<TxRow | null>(null);
  const [proof, setProof] = useState<TxRow | null>(null);
  const [pendingDelete, setPendingDelete] = useState<TxRow | null>(null);
  const [showFilter, setShowFilter] = useState(
    Boolean(filters.category || filters.account || filters.from || filters.to),
  );
  const [draft, setDraft] = useState({
    category: filters.category,
    account: filters.account,
    from: filters.from,
    to: filters.to,
  });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setDraft({
      category: filters.category,
      account: filters.account,
      from: filters.from,
      to: filters.to,
    });
  }, [filters.category, filters.account, filters.from, filters.to]);

  useEffect(() => {
    if (openNew) setModalOpen(true);
  }, [openNew]);

  function hrefWith(patch: Record<string, string | number | null>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(patch)) {
      if (value === null || value === "") params.delete(key);
      else params.set(key, String(value));
    }
    params.delete("new");
    const qs = params.toString();
    return qs ? `/transactions?${qs}` : "/transactions";
  }

  function applyFilter() {
    router.push(
      hrefWith({
        category: draft.category,
        account: draft.account,
        from: draft.from,
        to: draft.to,
        page: null,
      }),
    );
  }

  function resetFilter() {
    setDraft({ category: "", account: "", from: "", to: "" });
    router.push(hrefWith({ category: null, account: null, from: null, to: null, page: null }));
  }

  async function removeTransaction(row: TxRow) {
    setBusy(true);
    await fetch(`/api/transactions/${row.id}`, { method: "DELETE" });
    setBusy(false);
    setPendingDelete(null);
    router.refresh();
  }

  async function toggleSettled(row: TxRow) {
    setBusy(true);
    await fetch(`/api/transactions/${row.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ settled: !row.settled }),
    });
    setBusy(false);
    router.refresh();
  }

  function openCreate() {
    setEditing(null);
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditing(null);
    if (searchParams.get("new")) router.replace(hrefWith({}));
  }

  const rangeStart = total === 0 ? 0 : (page - 1) * perPage + 1;
  const rangeEnd = Math.min(page * perPage, total);
  const net = totals.income - totals.expense;

  return (
    <>
      {/* Page header */}
      <div className="flex flex-col items-start justify-between gap-md sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display-lg-mobile text-display-lg-mobile text-primary md:font-display-lg md:text-display-lg">
            Daftar Transaksi
          </h1>
          <p className="mt-xs font-body-md text-body-md text-on-surface-variant">
            Kelola semua pemasukan dan pengeluaran Anda.
          </p>
        </div>
        <div className="flex w-full items-center gap-sm sm:w-auto">
          <button
            onClick={() => setShowFilter((open) => !open)}
            className={`btn-ghost ${showFilter ? "border-primary text-primary" : ""}`}
          >
            <Icon name="filter" size={18} />
            Filter
          </button>
          <a
            className="btn-ghost hidden sm:inline-flex"
            href={`/api/transactions/export?${searchParams.toString()}`}
          >
            <Icon name="download" size={18} />
            CSV
          </a>
          <button onClick={openCreate} className="btn-primary w-full justify-center sm:w-auto">
            <Icon name="plus" size={18} />
            Tambah Transaksi
          </button>
        </div>
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-2 gap-sm lg:grid-cols-4">
        {[
          { label: "Pemasukan", value: totals.income, color: "text-[#10B981]" },
          { label: "Pengeluaran", value: totals.expense, color: "text-[#EF4444]" },
          {
            label: "Selisih Bersih",
            value: net,
            color: net >= 0 ? "text-[#10B981]" : "text-[#EF4444]",
          },
          {
            label: "Utang + Piutang",
            value: totals.receivable + totals.payable,
            color: "text-[#6366F1]",
          },
        ].map((item) => (
          <div key={item.label} className="card p-md">
            <p className="font-label-md text-label-md text-on-surface-variant uppercase">
              {item.label}
            </p>
            <p className={`mt-xs font-numeric-data text-headline-sm ${item.color}`}>
              {rupiah(item.value)}
            </p>
          </div>
        ))}
      </div>

      {/* Filter panel */}
      {showFilter ? (
        <div className="card animate-fade-in grid gap-md p-md md:grid-cols-4">
          <div>
            <label className="field-label" htmlFor="f-category">
              Kategori
            </label>
            <select
              id="f-category"
              className="field"
              value={draft.category}
              onChange={(event) => setDraft({ ...draft, category: event.target.value })}
            >
              <option value="">Semua kategori</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="f-account">
              Akun
            </label>
            <select
              id="f-account"
              className="field"
              value={draft.account}
              onChange={(event) => setDraft({ ...draft, account: event.target.value })}
            >
              <option value="">Semua akun</option>
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="f-from">
              Dari Tanggal
            </label>
            <input
              id="f-from"
              type="date"
              className="field"
              value={draft.from}
              onChange={(event) => setDraft({ ...draft, from: event.target.value })}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="f-to">
              Sampai Tanggal
            </label>
            <input
              id="f-to"
              type="date"
              className="field"
              value={draft.to}
              onChange={(event) => setDraft({ ...draft, to: event.target.value })}
            />
          </div>
          <div className="flex items-center gap-sm md:col-span-4">
            <button onClick={applyFilter} className="btn-primary">
              <Icon name="check" size={18} />
              Terapkan
            </button>
            <button onClick={resetFilter} className="btn-ghost">
              <Icon name="refresh" size={18} />
              Reset
            </button>
            {filters.q ? (
              <span className="ml-auto flex items-center gap-xs rounded-full border border-outline-variant bg-surface-container px-sm py-xs font-body-sm text-body-sm text-on-surface-variant">
                Pencarian: “{filters.q}”
                <Link href={hrefWith({ q: null, page: null })} className="text-primary">
                  <Icon name="close" size={14} />
                </Link>
              </span>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Tabs */}
      <div className="hide-scrollbar flex overflow-x-auto border-b border-outline-variant">
        {TABS.map((tab) => {
          const active = (filters.tab || "all") === tab.key;
          return (
            <Link
              key={tab.key}
              href={hrefWith({ tab: tab.key === "all" ? null : tab.key, page: null })}
              className={`px-md py-sm font-label-md text-label-md whitespace-nowrap uppercase transition-colors ${
                active
                  ? "border-b-2 border-primary text-primary"
                  : "text-on-surface-variant hover:text-primary"
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>

      {/* Table */}
      <div className="card flex flex-col overflow-hidden">
        <div className="hidden grid-cols-[1fr_2fr_1.5fr_auto] gap-sm border-b border-outline-variant bg-surface-container-low p-md font-label-md text-label-md tracking-wider text-on-surface-variant uppercase md:grid">
          <div>Tanggal</div>
          <div>Deskripsi &amp; Kategori</div>
          <div className="text-right">Nominal</div>
          <div className="w-28 text-center">Aksi</div>
        </div>

        <div className="flex flex-col">
          {rows.length === 0 ? (
            <div className="flex flex-col items-center gap-sm px-md py-xl text-center">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-surface-container text-on-surface-variant">
                <Icon name="receipt" size={24} />
              </span>
              <p className="font-numeric-data text-numeric-data text-on-surface">
                Belum ada transaksi
              </p>
              <p className="max-w-sm font-body-sm text-body-sm text-on-surface-variant">
                Coba ubah filter, atau catat transaksi pertama Anda pada periode ini.
              </p>
              <button onClick={openCreate} className="btn-primary mt-xs">
                <Icon name="plus" size={18} />
                Tambah Transaksi
              </button>
            </div>
          ) : (
            rows.map((row) => {
              const meta = TYPE_META[row.type];
              const isDebt = row.type === "receivable" || row.type === "payable";
              return (
                <div
                  key={row.id}
                  className="group grid grid-cols-1 items-center gap-sm border-b border-outline-variant p-md transition-colors last:border-b-0 hover:bg-surface-container-low/60 md:grid-cols-[1fr_2fr_1.5fr_auto]"
                >
                  <div className="font-body-sm text-body-sm text-on-surface">
                    {row.dateLabel}
                    <div className="mt-0.5 text-xs text-on-surface-variant">{row.timeLabel}</div>
                  </div>

                  <div className="min-w-0">
                    <div className="truncate font-numeric-data text-numeric-data text-on-surface">
                      {row.description}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-xs">
                      <span
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 font-label-md text-[10px] uppercase ${meta.tone}`}
                      >
                        {row.category}
                      </span>
                      {row.accountName ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-outline-variant px-2 py-0.5 font-label-md text-[10px] text-on-surface-variant uppercase">
                          <Icon name="wallet" size={11} />
                          {row.accountName}
                        </span>
                      ) : null}
                      {isDebt ? (
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-label-md text-[10px] uppercase ${
                            row.settled
                              ? "border-[#10B981]/25 bg-[#10B981]/10 text-[#10B981]"
                              : "border-[#F59E0B]/25 bg-[#F59E0B]/10 text-[#F59E0B]"
                          }`}
                        >
                          {row.settled ? "Lunas" : `Tempo ${row.dueLabel ?? "-"}`}
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div
                    className={`font-numeric-data text-numeric-data font-semibold md:text-right ${
                      row.type === "income" || row.type === "receivable"
                        ? "text-[#10B981]"
                        : "text-[#EF4444]"
                    }`}
                  >
                    {signedRupiah(row.type, row.amount)}
                  </div>

                  <div className="flex w-28 items-center justify-start gap-xs md:justify-center md:opacity-0 md:transition-opacity md:group-hover:opacity-100">
                    <button
                      onClick={() => row.proofUrl && setProof(row)}
                      disabled={!row.proofUrl}
                      title={row.proofUrl ? "Lihat bukti" : "Bukti tidak tersedia"}
                      className="icon-btn disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Icon name={row.proofUrl ? "photo" : "receipt"} size={18} />
                    </button>
                    {isDebt ? (
                      <button
                        onClick={() => toggleSettled(row)}
                        disabled={busy}
                        title={row.settled ? "Tandai belum lunas" : "Tandai lunas"}
                        className="icon-btn"
                      >
                        <Icon name="check" size={18} />
                      </button>
                    ) : null}
                    <button
                      onClick={() => {
                        setEditing(row);
                        setModalOpen(true);
                      }}
                      title="Edit"
                      className="icon-btn"
                    >
                      <Icon name="pencil" size={18} />
                    </button>
                    <button
                      onClick={() => setPendingDelete(row)}
                      title="Hapus"
                      className="icon-btn hover:text-[#EF4444]"
                    >
                      <Icon name="trash" size={18} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between bg-surface-container-lowest p-md font-body-sm text-body-sm text-on-surface-variant">
          <span>
            Menampilkan {rangeStart}-{rangeEnd} dari {total} transaksi
          </span>
          <div className="flex items-center gap-xs">
            <Link
              aria-disabled={page <= 1}
              href={page <= 1 ? "#" : hrefWith({ page: page - 1 })}
              className={`rounded border border-outline-variant p-xs transition-colors hover:bg-surface-container ${
                page <= 1 ? "pointer-events-none opacity-50" : ""
              }`}
            >
              <Icon name="chevronLeft" size={18} />
            </Link>
            <span className="px-sm">
              {page} / {pageCount}
            </span>
            <Link
              aria-disabled={page >= pageCount}
              href={page >= pageCount ? "#" : hrefWith({ page: page + 1 })}
              className={`rounded border border-outline-variant p-xs transition-colors hover:bg-surface-container ${
                page >= pageCount ? "pointer-events-none opacity-50" : ""
              }`}
            >
              <Icon name="chevronRight" size={18} />
            </Link>
          </div>
        </div>
      </div>

      <TransactionModal
        open={modalOpen}
        onClose={closeModal}
        onSaved={() => router.refresh()}
        accounts={accounts}
        editing={editing}
      />

      <Modal
        open={Boolean(proof)}
        onClose={() => setProof(null)}
        title="Bukti Transaksi"
        subtitle={proof?.description}
        width="max-w-lg"
      >
        <div className="p-lg">
          {proof?.proofUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={proof.proofUrl}
              alt={`Bukti ${proof.description}`}
              className="max-h-[60vh] w-full rounded-lg border border-outline-variant object-cover"
            />
          ) : null}
          <p className="mt-sm font-body-sm text-body-sm text-on-surface-variant">
            {proof?.note ?? "Tidak ada catatan tambahan."}
          </p>
        </div>
      </Modal>

      <Modal
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        title="Hapus Transaksi?"
        subtitle="Tindakan ini tidak dapat dibatalkan."
        width="max-w-md"
      >
        <div className="flex flex-col gap-md p-lg">
          <div className="rounded-lg border border-outline-variant bg-surface-container-low p-md">
            <p className="font-numeric-data text-numeric-data text-on-surface">
              {pendingDelete?.description}
            </p>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              {pendingDelete?.dateLabel} · {pendingDelete ? rupiah(pendingDelete.amount) : ""}
            </p>
          </div>
          <div className="flex justify-end gap-sm">
            <button className="btn-ghost" onClick={() => setPendingDelete(null)}>
              Batal
            </button>
            <button
              className="btn-primary bg-[#EF4444]"
              disabled={busy}
              onClick={() => pendingDelete && removeTransaction(pendingDelete)}
            >
              <Icon name="trash" size={18} />
              Hapus
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
