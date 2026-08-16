"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icon";
import { rupiah } from "@/lib/format";

export type SettingsForm = {
  storeName: string;
  ownerName: string;
  city: string;
  phone: string;
  monthlyTarget: string;
};

export function SettingsClient({ initial }: { initial: SettingsForm }) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  function setTheme(next: boolean) {
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      window.localStorage.setItem("cashbook-theme", next ? "dark" : "light");
    } catch {
      /* ignore */
    }
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setMessage(null);
    const response = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        storeName: form.storeName,
        ownerName: form.ownerName,
        city: form.city,
        phone: form.phone,
        monthlyTarget: Number(form.monthlyTarget || 0),
      }),
    });
    setSaving(false);
    setMessage(response.ok ? "Pengaturan tersimpan." : "Gagal menyimpan pengaturan.");
    if (response.ok) router.refresh();
  }

  return (
    <>
      <div>
        <h1 className="font-display-lg-mobile text-display-lg-mobile text-primary md:font-display-lg md:text-display-lg">
          Pengaturan
        </h1>
        <p className="mt-xs font-body-md text-body-md text-on-surface-variant">
          Profil usaha, target omzet, dan tampilan aplikasi.
        </p>
      </div>

      <div className="grid gap-lg lg:grid-cols-[2fr_1fr]">
        <form onSubmit={save} className="card grid gap-md p-lg sm:grid-cols-2">
          <h2 className="font-headline-sm text-headline-sm text-primary sm:col-span-2">
            Profil Usaha
          </h2>
          <div className="sm:col-span-2">
            <label className="field-label" htmlFor="s-store">
              Nama Toko
            </label>
            <input
              id="s-store"
              className="field"
              value={form.storeName}
              onChange={(event) => setForm({ ...form, storeName: event.target.value })}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="s-owner">
              Nama Pemilik
            </label>
            <input
              id="s-owner"
              className="field"
              value={form.ownerName}
              onChange={(event) => setForm({ ...form, ownerName: event.target.value })}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="s-city">
              Kota
            </label>
            <input
              id="s-city"
              className="field"
              value={form.city}
              onChange={(event) => setForm({ ...form, city: event.target.value })}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="s-phone">
              Nomor WhatsApp
            </label>
            <input
              id="s-phone"
              className="field"
              value={form.phone}
              onChange={(event) => setForm({ ...form, phone: event.target.value })}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="s-target">
              Target Omzet Bulanan
            </label>
            <input
              id="s-target"
              type="number"
              className="field"
              value={form.monthlyTarget}
              onChange={(event) => setForm({ ...form, monthlyTarget: event.target.value })}
            />
            <p className="mt-1 font-body-sm text-[12px] text-on-surface-variant">
              {rupiah(Number(form.monthlyTarget || 0))}
            </p>
          </div>
          <div className="flex items-center gap-sm sm:col-span-2">
            <button type="submit" disabled={saving} className="btn-primary">
              <Icon name="check" size={18} />
              {saving ? "Menyimpan..." : "Simpan Perubahan"}
            </button>
            {message ? (
              <span className="font-body-sm text-body-sm text-on-surface-variant">{message}</span>
            ) : null}
          </div>
        </form>

        <div className="flex flex-col gap-lg">
          <section className="card flex flex-col gap-sm p-lg">
            <h2 className="font-headline-sm text-headline-sm text-primary">Tampilan</h2>
            <div className="grid grid-cols-2 gap-sm">
              <button
                onClick={() => setTheme(false)}
                className={`flex flex-col items-center gap-xs rounded-lg border p-md transition-colors ${
                  dark
                    ? "border-outline-variant text-on-surface-variant hover:bg-surface-container"
                    : "border-primary bg-surface-container-low text-primary"
                }`}
              >
                <Icon name="sun" size={22} />
                <span className="font-label-md text-label-md uppercase">Terang</span>
              </button>
              <button
                onClick={() => setTheme(true)}
                className={`flex flex-col items-center gap-xs rounded-lg border p-md transition-colors ${
                  dark
                    ? "border-primary bg-surface-container-low text-primary"
                    : "border-outline-variant text-on-surface-variant hover:bg-surface-container"
                }`}
              >
                <Icon name="moon" size={22} />
                <span className="font-label-md text-label-md uppercase">Gelap</span>
              </button>
            </div>
          </section>

          <section className="card flex flex-col gap-sm p-lg">
            <h2 className="font-headline-sm text-headline-sm text-primary">Tentang</h2>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              CashBook UMKM membantu pelaku usaha kecil mencatat arus kas harian, memantau utang
              piutang, mengelola stok, dan membuat laporan bulanan dalam hitungan detik.
            </p>
            <ul className="flex flex-col gap-xs font-body-sm text-body-sm text-on-surface">
              <li className="flex items-center gap-xs">
                <Icon name="check" size={16} className="text-[#10B981]" /> Data tersimpan di
                PostgreSQL
              </li>
              <li className="flex items-center gap-xs">
                <Icon name="check" size={16} className="text-[#10B981]" /> Ekspor CSV untuk
                akuntan
              </li>
              <li className="flex items-center gap-xs">
                <Icon name="check" size={16} className="text-[#10B981]" /> Mode gelap &amp; responsif
              </li>
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}
