"use client";

import { useEffect, useState } from "react";
import { Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { useRequireAuth } from "@/lib/auth-context";
import Header from "@/components/Header";
import { formatIDR } from "@/components/CurrencyText";
import { compressImageToDataUrl } from "@/lib/image";
import { computeCustom, validateMenu, CustomMenu, FORMULA_STEPS, SETTING_VARS } from "@/lib/customMenu";

const blank = (): CustomMenu => ({
  id: "",
  label: "",
  params: [
    { key: "tebalPlat", label: "Tebal Plat", unit: "mm" },
    { key: "tinggi", label: "Tinggi", unit: "m" },
    { key: "lebar", label: "Lebar", unit: "m" },
    { key: "panjang", label: "Panjang", unit: "m" },
    { key: "tinggiBed", label: "Tinggi Bed", unit: "m" },
  ],
  formulas: Object.fromEntries(FORMULA_STEPS.map(([k, , f]) => [k, f])),
});

export default function AdminMenuPage() {
  const { user, loading } = useRequireAuth();
  const [menus, setMenus] = useState<CustomMenu[]>([]);
  const [menu, setMenu] = useState<CustomMenu>(blank);
  const [test, setTest] = useState<Record<string, number>>({});
  const [sample, setSample] = useState<any>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmId, setConfirmId] = useState("");

  const load = () =>
    fetch("/api/menus")
      .then((r) => r.json())
      .then((d) => (d.menus ? setMenus(d.menus) : setMsg(d.error)));

  useEffect(() => {
    load();
    fetch("/api/settings?type=u-ditch").then((r) => r.json()).then((d) => setSample(d.settings));
  }, []);

  if (loading || !user)
    return <div className="flex min-h-screen items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-navy" /></div>;
  if (user.role !== "admin") return <p className="p-8 text-navy">Halaman ini khusus admin.</p>;

  const setParam = (i: number, field: string, v: string) =>
    setMenu({ ...menu, params: menu.params.map((p, j) => (j === i ? { ...p, [field]: v } : p)) });

  const invalid = validateMenu({ ...menu, label: menu.label || "-" });
  let preview = invalid;
  if (!invalid && sample) {
    try {
      const r = computeCustom(menu, test, sample);
      preview = `Jawa ${formatIDR(r.totalJawa)}, luar Jawa ${formatIDR(r.totalLuarJawa)}`;
    } catch (e) {
      preview = (e as Error).message;
    }
  }

  const send = async (url: string, init: RequestInit, done: string) => {
    setBusy(true);
    const res = await fetch(url, init);
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    setMsg(res.ok ? done : data.error || "Gagal menyimpan");
    if (res.ok) {
      setMenu(blank());
      setConfirmId("");
      load();
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f6fb] pb-20">
      <Header title="Kelola Menu Cetakan" showBack />
      <main className="mx-auto max-w-4xl space-y-4 px-4 py-8">
        {menus.length > 0 && (
          <div className="card divide-y divide-navy/5 px-5 py-2">
            {menus.map((m) => (
              <div key={m.id} className="flex items-center gap-3 py-2 text-sm text-navy">
                <span className="flex-1 font-semibold">{m.label}</span>
                <button aria-label={`Ubah ${m.label}`} onClick={() => { setMenu(m); setMsg(""); }}><Pencil className="h-4 w-4" /></button>
                {confirmId === m.id ? (
                  <button className="text-xs font-bold text-red-600" onClick={() => send(`/api/menus?id=${m.id}`, { method: "DELETE" }, "Menu dihapus")}>Ya, hapus</button>
                ) : (
                  <button aria-label={`Hapus ${m.label}`} onClick={() => setConfirmId(m.id)}><Trash2 className="h-4 w-4" /></button>
                )}
              </div>
            ))}
          </div>
        )}

        <div className="card space-y-4 p-5">
          <p className="section-label">{menu.id ? "Ubah menu" : "Menu baru"}</p>
          <input className="input-field w-full" placeholder="Nama tipe cetakan" value={menu.label} onChange={(e) => setMenu({ ...menu, label: e.target.value })} />
          <label className="block text-xs text-navy/60">
            Gambar menu (opsional){" "}
            <input type="file" accept="image/*" onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              try {
                const image = await compressImageToDataUrl(file, { maxDimension: 480, maxBase64Length: 35000 });
                setMenu((m) => ({ ...m, image }));
              } catch (err) {
                setMsg((err as Error).message);
              }
            }} />
          </label>

          <p className="text-sm font-bold text-navy">Parameter yang diisi user (kode, label, satuan, nilai uji)</p>
          {menu.params.map((p, i) => (
            <div key={i} className="flex gap-2">
              {(["key", "label", "unit"] as const).map((f) => (
                <input key={f} aria-label={f} className="input-field w-full min-w-0" value={p[f]} onChange={(e) => setParam(i, f, e.target.value)} />
              ))}
              <input type="number" step="any" aria-label="nilai uji" className="input-field w-24 shrink-0" onChange={(e) => setTest({ ...test, [p.key]: Number(e.target.value) })} />
              <button aria-label="Hapus parameter" onClick={() => setMenu({ ...menu, params: menu.params.filter((_, j) => j !== i) })}><X className="h-4 w-4 text-navy" /></button>
            </div>
          ))}
          <button className="flex items-center gap-1 text-xs font-bold text-navy" onClick={() => setMenu({ ...menu, params: [...menu.params, { key: "", label: "", unit: "m" }] })}>
            <Plus className="h-4 w-4" /> Tambah parameter
          </button>

          <p className="text-sm font-bold text-navy">Rumus</p>
          <p className="break-words text-xs text-navy/60">
            Gunakan kode parameter, + - * / ^ ( ), sqrt, min, max, ceil, floor, round, abs. Desimal pakai titik.
            Variabel pengaturan: {SETTING_VARS.join(", ")}. Hasil rumus di atas bisa dipakai dengan kode di dalam kurung.
          </p>
          {FORMULA_STEPS.map(([k, label]) => (
            <label key={k} className="block text-xs text-navy/70">
              {label} ({k})
              <textarea rows={k === "hargaMaterial" || k === "totalJawa" ? 2 : 1} className="input-field mt-1 w-full font-mono text-xs" value={menu.formulas[k] ?? ""} onChange={(e) => setMenu({ ...menu, formulas: { ...menu.formulas, [k]: e.target.value } })} />
            </label>
          ))}

          <p className="rounded-lg bg-navy/5 p-3 text-sm text-navy">Uji coba (harga dasar U Ditch): {preview ?? "memuat..."}</p>
          {msg && <p role="status" className="text-sm text-navy">{msg}</p>}
          <div className="flex gap-2">
            <button className="btn-primary" disabled={busy} onClick={() => send("/api/menus", { method: "POST", body: JSON.stringify(menu) }, "Menu tersimpan")}>Simpan menu</button>
            {menu.id && <button className="btn-ghost" onClick={() => setMenu(blank())}>Batal</button>}
          </div>
        </div>
      </main>
    </div>
  );
}