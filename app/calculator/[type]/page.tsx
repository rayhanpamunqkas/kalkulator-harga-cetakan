"use client";

import { toConfig } from "@/lib/customMenu";
import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { Loader2, Settings2, Save, Info, ChevronDown, Check } from "lucide-react";
import { useRequireAuth } from "@/lib/auth-context";
import Header from "@/components/Header";
import { CALCULATORS, CalcType, ComputeResult, FieldDef } from "@/lib/calculatorConfigs";
import { CalcSettings } from "@/lib/sheets";
import {
  LAINNYA_DEFAULT_VALUES,
  LAINNYA_GROUPS,
  LAINNYA_GROUP_LABELS,
  lainnyaKey,
} from "@/lib/lainnyaSettings";
import { formatIDR, formatNum } from "@/components/CurrencyText";
import UDitchDiagram from "@/components/UDitchDiagram";
import BoxCulvertDiagram from "@/components/BoxCulvertDiagram";
import SquarePilesDiagram from "@/components/SquarePilesDiagram";

/** Semua key CalcSettings yang bertipe angka (kecuali "type"). */
type NumericSettingKey = Exclude<keyof CalcSettings, "type">;

const DEFAULT_SETTINGS_CLIENT: Omit<CalcSettings, "type"> = {
  hargaPlatBesi: 0,
  hargaProfilBaja: 0,
  massaJenisPlat: 0,
  upahMultiplier: 0,
  assesorisMultiplier: 0,
  luarJawaMultiplier: 0,
  skala: 0,
  kaliMaterial: 0,
  safetyFactor: 0,
  faktorKaliPengaku: 0,
  bungaDiskonto: 0,
  lamaDiskonto: 0,
  // Pengaturan per-range khusus menu "Lainnya"
  ...LAINNYA_DEFAULT_VALUES,
};

/* ============================================================
   LABEL TAMPILAN (OVERRIDE) — HANYA UNTUK UI
   ============================================================ */

function getDisplayLabel(field: FieldDef): string {
  if (field.fixedLabel) return field.label;
  const { key, section, label } = field;

  // Box Culvert: tebal (t)
  if (key === "tebal") return "Tebal (t)";

  if (section === "dinding") {
    if (key === "tebalPlat") return "Tebal Plat Dinding";
    if (key === "tinggiKaki") return "Tinggi Dinding (H1)";
    if (key === "lebar") return "Lebar Dinding (W)";
    if (key === "panjangSpan") return "Panjang Span Dinding (L)";
  }

  if (section === "bed") {
    if (key === "tebalPlatBed") return "Tebal Plat Bed";
    if (key === "tinggiKakiBed") return "Tinggi Bed (H2)";
    if (key === "lebarBed") return "Lebar Bed (W)";
    if (key === "lebarBedDisplay") return "Lebar Bed (W)";
    if (key === "panjangSpanBed") return "Panjang Span Bed (L)";
    if (key === "panjangSpanBedDisplay") return "Panjang Span Bed (L)";
  }

  if (label.includes("Tinggi Kaki")) return label.replace("Tinggi Kaki", "Tinggi");

  return label;
}

/* ============================================================
   FITUR POPUP REKOMENDASI (HANYA TAMPILAN)
   ============================================================ */

type Recommendation = {
  value: number;
  description: string;
};

const SAFETY_FACTOR_RECOMMENDATIONS: Recommendation[] = [
  {
    value: 1.1,
    description:
      "Jika perkiraan waste material sedikit dan risiko kenaikan harga material maupun upah tidak ada.",
  },
  {
    value: 1.2,
    description:
      "Jika perkiraan waste material sedang dan risiko kenaikan harga material maupun upah tidak ada.",
  },
  {
    value: 1.3,
    description:
      "Jika perkiraan waste material banyak dan risiko kenaikan harga material maupun upah ada.",
  },
];

const FAKTOR_KALI_PENGAKU_RECOMMENDATIONS: Recommendation[] = [
  { value: 0.7, description: "Cetakan U Ditch" },
  { value: 1.7, description: "Cetakan Box Culvert" },
  { value: 0.5, description: "Cetakan Full / Half Slab" },
  { value: 0.6, description: "Cetakan Sepatu Pancang" },
];

function RecommendationPopup({
  title,
  items,
  onSelect,
}: {
  title: string;
  items: Recommendation[];
  onSelect: (v: number) => void;
}) {
  return (
    <div className="absolute right-0 top-full z-40 w-72 pt-1">
      <div className="rounded-xl border border-navy/10 bg-white p-3 shadow-xl ring-1 ring-black/5">
        <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-navy/50">
          {title}
        </p>
        <ul className="space-y-1.5">
          {items.map((it) => (
            <li key={it.value}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onSelect(it.value);
                }}
                className="group flex w-full cursor-pointer items-start gap-2 rounded-lg p-2 text-left transition hover:bg-accent-yellow/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-yellow/60 active:bg-accent-yellow/40"
              >
                <span className="mt-0.5 flex h-6 min-w-8 shrink-0 items-center justify-center rounded-md bg-navy px-1.5 text-[11px] font-bold text-white transition group-hover:bg-accent-yellow group-hover:text-navy">
                  {String(it.value).replace(".", ",")}
                </span>
                <span className="text-[11px] leading-snug text-navy/70">
                  {it.description}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function FieldInput({
  field,
  value,
  onChange,
  recommendations,
  onFocusField,
  onBlurField,
}: {
  field: FieldDef;
  value: number;
  onChange: (v: number) => void;
  recommendations?: Recommendation[];
  onFocusField?: (key: string) => void;
  onBlurField?: (key: string) => void;
}) {
  const readOnly = !!field.linkedFrom;
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);

  const [text, setText] = useState<string>(String(value));
  const [dirty, setDirty] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);

  const showPopup = open || pinned;
  const displayLabel = getDisplayLabel(field);

  useEffect(() => {
    if (!showPopup) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
        setPinned(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [showPopup]);

  const handleFocus = () => {
    setDirty(false);
    setText("");
    onFocusField?.(field.key);
  };

  const handleBlur = () => {
    if (!dirty) {
      setText(String(value));
    } else if (text === "" || text === "-" || text === ".") {
      setText("0");
      onChange(0);
    } else {
      setText(String(value));
    }
    onBlurField?.(field.key);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setText(raw);
    setDirty(true);
    const parsed = raw === "" || raw === "-" || raw === "." ? 0 : parseFloat(raw);
    onChange(Number.isFinite(parsed) ? parsed : 0);
  };

  const handleSelect = (v: number) => {
    setDirty(true);
    setText(String(v));
    onChange(v);
    setPinned(false);
    setOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const container = e.currentTarget.closest("main") || document;
    const focusable = Array.from(
      container.querySelectorAll<HTMLInputElement>('input[type="number"]:not(:disabled)')
    );
    const idx = focusable.indexOf(e.currentTarget);
    if (idx > -1 && idx < focusable.length - 1) {
      focusable[idx + 1].focus();
      focusable[idx + 1].select();
    } else {
      e.currentTarget.blur();
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative flex items-center justify-between gap-3 py-2"
      onMouseLeave={() => setOpen(false)}
    >
      <label className="flex items-center gap-1.5 text-sm text-navy/80">
        {displayLabel}
        {recommendations && (
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => {
              e.preventDefault();
              setPinned((s) => !s);
            }}
            className="cursor-pointer rounded-full p-0.5 text-navy/30 transition hover:text-accent-yellow focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-yellow/50"
            aria-label={`Lihat rekomendasi ${displayLabel}`}
          >
            <Info className="h-3.5 w-3.5" />
          </button>
        )}
      </label>

      <div
        className="flex w-36 shrink-0 items-stretch overflow-hidden rounded-lg border border-navy/15 bg-white transition focus-within:border-accent-yellow focus-within:ring-2 focus-within:ring-accent-yellow/40 sm:w-44"
        onMouseEnter={() => recommendations && setOpen(true)}
      >
        <input
          type="number"
          step="any"
          value={readOnly ? String(value) : text}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          disabled={readOnly}
          className="w-full min-w-0 border-0 bg-transparent px-3 py-2 text-right text-sm text-navy outline-none disabled:cursor-not-allowed disabled:bg-navy/[0.04] disabled:text-navy/50"
        />
        <span className="flex w-11 shrink-0 select-none items-center justify-center bg-navy text-[10px] font-bold text-white">
          {field.unit}
        </span>
      </div>

      {recommendations && showPopup && (
        <RecommendationPopup
          title={`Rekomendasi ${displayLabel}`}
          items={recommendations}
          onSelect={handleSelect}
        />
      )}
    </div>
  );
}

/* ============================================================
   DROPDOWN CUSTOM (senada dengan input & popup rekomendasi)
   ============================================================ */

function SelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: number;
  options: { value: number; label: string }[];
  onChange: (v: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  const current = options.find((o) => o.value === value) ?? options[0];

  return (
    <div
      ref={containerRef}
      className="relative flex items-center justify-between gap-3 py-2"
    >
      <label className="text-sm text-navy/80">{label}</label>

      <div className="relative w-36 shrink-0 sm:w-44">
        <button
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpen(false);
          }}
          className={`flex w-full items-stretch overflow-hidden rounded-lg border bg-white text-left text-sm text-navy transition focus:outline-none ${
            open
              ? "border-accent-yellow ring-2 ring-accent-yellow/40"
              : "border-navy/15 focus-visible:border-accent-yellow focus-visible:ring-2 focus-visible:ring-accent-yellow/40"
          }`}
        >
          <span className="min-w-0 flex-1 truncate px-3 py-2">{current.label}</span>
          <span className="flex w-11 shrink-0 items-center justify-center bg-navy text-white">
            <ChevronDown
              className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`}
            />
          </span>
        </button>

        {open && (
          <ul
            role="listbox"
            className="absolute right-0 top-full z-40 mt-1 w-full min-w-[10rem] rounded-xl border border-navy/10 bg-white p-1.5 shadow-xl ring-1 ring-black/5"
          >
            {options.map((o) => {
              const selected = o.value === value;
              return (
                <li key={o.value}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      onChange(o.value);
                      setOpen(false);
                    }}
                    className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-yellow/60 ${
                      selected
                        ? "bg-accent-yellow/25 font-semibold text-navy"
                        : "text-navy/70 hover:bg-accent-yellow/25 hover:text-navy"
                    }`}
                  >
                    {o.label}
                    {selected && <Check className="h-3.5 w-3.5 text-navy" />}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

/* ============================================================
   Halaman Kalkulator
   ============================================================ */

export default function CalculatorPage() {
  const { user, loading } = useRequireAuth();
  const params = useParams();
  const type = params.type as CalcType;
  const builtIn = CALCULATORS[type];
  // undefined = sedang dimuat, null = tidak ditemukan
  const [custom, setCustom] = useState<ReturnType<typeof toConfig> | null>();
  const [calcError, setCalcError] = useState("");
  const config = builtIn ?? custom;

  useEffect(() => {
    if (builtIn) return;
    fetch("/api/menus")
      .then((r) => r.json())
      .then((d) => {
        const found = d.menus?.find((m: { id: string }) => m.id === type);
        setCustom(found ? toConfig(found) : null);
      })
      .catch(() => setCustom(null));
  }, [type, builtIn]);
  const showDiagram = type === "u-ditch" || type === "box-culvert" || type === "square-piles";

  const [inputs, setInputs] = useState<Record<string, number>>({});
  const [settings, setSettings] = useState<CalcSettings>({ type, ...DEFAULT_SETTINGS_CLIENT });
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [result, setResult] = useState<ComputeResult | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");
  const [activeField, setActiveField] = useState<string | null>(null);

  useEffect(() => {
    if (!config) return;
    fetch(`/api/settings?type=${type}`)
      .then((r) => r.json())
      .then((d) => {
        // Merge dengan default supaya field yang belum ada di respons
        // tidak menjadi undefined.
        if (d.settings) setSettings({ ...DEFAULT_SETTINGS_CLIENT, ...d.settings, type });
      })
      .catch(() => {})
      .finally(() => setSettingsLoaded(true));
  }, [type, config]);

  useEffect(() => {
    if (!config) return;
    setInputs((prev) => {
      const next = { ...prev };
      for (const f of config.fieldsUser) {
        if (f.linkedFrom && f.linkedFrom !== "__formula__" && prev[f.linkedFrom] !== undefined) {
          next[f.key] = prev[f.linkedFrom];
        }
      }

      const hasFormula = (key: string) =>
        config.fieldsUser.some(
          (f) => f.key === key && f.linkedFrom === "__formula__"
        );

      // tebalPlatBed = tinggiKakiBed * 50  (U Ditch & Box Culvert)
      if (hasFormula("tebalPlatBed")) {
        next.tebalPlatBed = (prev.tinggiKakiBed || 0) * 50;
      }

      // lebarBed = lebar + tebal * 2  (Box Culvert)
      if (hasFormula("lebarBed")) {
        next.lebarBed = (prev.lebar || 0) + (prev.tebal || 0) * 2;
      }

      // panjangSpanBed = panjangSpan + tebal * 2  (Box Culvert)
      if (hasFormula("panjangSpanBed")) {
        next.panjangSpanBed = (prev.panjangSpan || 0) + (prev.tebal || 0) * 2;
      }

      return next;
    });
  }, [inputs.lebar, inputs.panjangSpan, inputs.tebal, inputs.tinggiKakiBed, config]);

  if (!config) {
    if (custom === undefined) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#f4f6fb]">
          <Loader2 className="h-6 w-6 animate-spin text-navy" />
        </div>
      );
    }
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f4f6fb] text-navy">
        Jenis kalkulator tidak ditemukan.
      </div>
    );
  }

  if (loading || !user || !settingsLoaded) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f4f6fb]">
        <Loader2 className="h-6 w-6 animate-spin text-navy" />
      </div>
    );
  }

  const isAdmin = user.role === "admin";

  const set = (key: string) => (v: number) => setInputs((p) => ({ ...p, [key]: v }));

  // Tampilan user: HANYA parameter dinding & bed (+ "utama" untuk tipe yang
  // tidak punya dinding/bed, mis. Marine-Hexagon & Lainnya).
  const sections: Record<string, FieldDef[]> = {
    utama: config.fieldsUser.filter((f) => f.section === "utama"),
    dinding: config.fieldsUser.filter((f) => f.section === "dinding"),
    bed: config.fieldsUser.filter((f) => f.section === "bed"),
  };

  const isEmptyConfig = config.fieldsUser.length === 0;

  const luasanBasahDinding = result?.dinding?.luasanBasahDinding;
  const luasanBasahBed = result?.bed?.luasanBasahBed;
  const hasLuasanBasah = luasanBasahDinding !== undefined || luasanBasahBed !== undefined;

  // Menu "Lainnya": opsi Standar / Non Standar hanya muncul jika
  // luasan basah masuk range 3 (61–100) atau range 4 (>100), yaitu > 60 m².
  const showModelProduk = type === "lainnya" && (inputs.luasanBasah ?? 0) > 60;

  const handleGenerate = () => {
    try {
      setResult(config.compute(inputs, settings));
      setCalcError("");
    } catch (e) {
      setResult(null);
      setCalcError((e as Error).message);
    }
  };

  const handleSaveSettings = async () => {
    setSavingSettings(true);
    setSaveMsg("");
    const res = await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    setSavingSettings(false);
    setSaveMsg(res.ok ? "Pengaturan tersimpan ke Google Sheet." : "Gagal menyimpan pengaturan.");
    setTimeout(() => setSaveMsg(""), 3000);
  };

  return (
    <div className="min-h-screen bg-[#f4f6fb] pb-20">
      <Header title={`Kalkulator Harga Cetakan ${config.title}`} showBack />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-accent-yellow">
              {isAdmin ? "Tampilan Admin" : "Tampilan User"}
            </p>
            <h2 className="accent-underline mt-1 text-xl font-bold text-navy sm:text-2xl">
              {config.title}
            </h2>
          </div>
        </div>

        {isEmptyConfig && (
          <div className="card mb-6 border-2 border-dashed border-navy/20 bg-navy/[0.02] p-6 text-center">
            <p className="text-sm font-semibold text-navy">
              Kalkulator "{config.title}" masih dalam pengembangan.
            </p>
            <p className="mt-1 text-xs text-navy/50">
              Parameter dan rumus perhitungan belum tersedia untuk jenis ini.
            </p>
          </div>
        )}

        {isAdmin && !isEmptyConfig && (
          <AdminSettingsPanel
            type={type}
            settings={settings}
            setSettings={setSettings}
            onSave={handleSaveSettings}
            saving={savingSettings}
            saveMsg={saveMsg}
          />
        )}

        {/* ==================== GRID UTAMA ====================
            Urutan mobile : Diagram → Dinding → Bed → Total Harga
            Urutan desktop: Dinding | Diagram
                            Bed     | Total Harga
            ==================================================== */}
        {!isEmptyConfig && (
          <div className="grid gap-3 lg:grid-cols-2">
            {/* Parameter "utama" (hanya untuk tipe tanpa dinding/bed) */}
            {sections.utama.length > 0 && (
              <div className="card order-1 p-5 sm:p-6 lg:col-span-2 lg:order-1">
                <p className="section-label">Parameter</p>
                <div className="divide-y divide-navy/5">
                  {sections.utama.map((f) => (
                    <FieldInput
                      key={f.key}
                      field={f}
                      value={inputs[f.key] ?? 0}
                      onChange={set(f.key)}
                    />
                  ))}

                  {/* Dropdown Standar / Non Standar (khusus Lainnya, range 3 & 4) */}
                  {showModelProduk && (
                    <SelectField
                      label="Model Produk"
                      value={inputs.nonStandar ?? 0}
                      onChange={set("nonStandar")}
                      options={[
                        { value: 0, label: "Standar" },
                        { value: 1, label: "Non Standar" },
                      ]}
                    />
                  )}
                </div>
              </div>
            )}

            {/* Parameter Dinding — mobile: urutan 2, desktop: kolom kiri baris 1 */}
            {sections.dinding.length > 0 && (
              <div className="card order-2 p-5 sm:p-6 lg:order-1">
                <p className="section-label">Parameter Dinding</p>
                <div className="divide-y divide-navy/5">
                  {sections.dinding.map((f) => (
                    <FieldInput
                      key={f.key}
                      field={f}
                      value={inputs[f.key] ?? 0}
                      onChange={set(f.key)}
                      onFocusField={setActiveField}
                      onBlurField={() => setActiveField(null)}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Diagram Referensi — mobile: urutan 1, desktop: kolom kanan baris 1 */}
            {showDiagram && (
              <div className="card order-1 flex min-h-[260px] flex-col px-3 pt-3 pb-2 sm:px-4 sm:pt-4 sm:pb-3 lg:order-2">
                <p className="section-label">Diagram Referensi</p>
                <div className="flex flex-1 items-center justify-center">
                  {type === "u-ditch" && <UDitchDiagram highlight={activeField} />}
                  {type === "box-culvert" && <BoxCulvertDiagram highlight={activeField} />}
                  {type === "square-piles" && <SquarePilesDiagram highlight={activeField} />}
                </div>
              </div>
            )}

            {/* Parameter Bed — mobile: urutan 3, desktop: kolom kiri baris 2 */}
            {sections.bed.length > 0 && (
              <div className="card order-3 p-5 sm:p-6 lg:order-3">
                <p className="section-label">Parameter Bed</p>
                <div className="divide-y divide-navy/5">
                  {sections.bed.map((f) => (
                    <FieldInput
                      key={f.key}
                      field={f}
                      value={inputs[f.key] ?? 0}
                      onChange={set(f.key)}
                      onFocusField={setActiveField}
                      onBlurField={() => setActiveField(null)}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Total Harga — mobile: urutan 4, desktop: kolom kanan baris 2 */}
            <div className="card navy-gradient relative order-4 overflow-hidden p-5 text-white sm:p-6 lg:order-4">
              <div className="grid-overlay absolute inset-0 opacity-20" />
              <div className="relative">
                <p className="section-label !text-accent-yellow">Total Harga</p>
                <div className="mt-3 space-y-3">
                  <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                    <p className="text-xs text-white/60">Total Harga / Set Cetakan (Jawa)</p>
                    <p className="mt-1 text-xl font-bold text-accent-yellow sm:text-2xl">
                      {result ? formatIDR(result.totalJawa) : "—"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                    <p className="text-xs text-white/60">
                      Total Harga / Set Cetakan (Luar Jawa)
                    </p>
                    <p className="mt-1 text-xl font-bold text-accent-yellow sm:text-2xl">
                      {result ? formatIDR(result.totalLuarJawa) : "—"}
                    </p>
                  </div>
                </div>
                {!result && (
                  <p className="mt-3 text-[11px] text-white/50">
                    Isi parameter di atas lalu klik <b>Generate Harga</b>.
                  </p>
                )}
                <button onClick={handleGenerate} className="btn-accent mt-4 w-full">
                  Generate Harga
                </button>
                {calcError && <p role="alert" className="mt-2 text-xs text-accent-yellow">{calcError}</p>}
              </div>
            </div>
          </div>
        )}

        {/* ==================== OUTPUT (KHUSUS ADMIN) ==================== */}
        {!isEmptyConfig && isAdmin && result && (
          <div className="mt-6 grid gap-3 lg:grid-cols-3">
            {hasLuasanBasah && (
              <div className="card p-5 sm:p-6 lg:col-span-2">
                <p className="section-label">Luasan Basah</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  {luasanBasahDinding !== undefined && (
                    <div className="rounded-xl bg-navy/5 p-4">
                      <p className="mb-2 text-xs font-bold uppercase tracking-wide text-navy/50">
                        Dinding
                      </p>
                      <div className="flex items-baseline justify-between">
                        <span className="text-sm text-navy/70">Luasan Basah</span>
                        <span className="text-lg font-bold text-navy">
                          {formatNum(luasanBasahDinding)} m²
                        </span>
                      </div>
                    </div>
                  )}
                  {luasanBasahBed !== undefined && (
                    <div className="rounded-xl bg-navy/5 p-4">
                      <p className="mb-2 text-xs font-bold uppercase tracking-wide text-navy/50">
                        Bed
                      </p>
                      <div className="flex items-baseline justify-between">
                        <span className="text-sm text-navy/70">Luasan Basah</span>
                        <span className="text-lg font-bold text-navy">
                          {formatNum(luasanBasahBed)} m²
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="card p-5 sm:p-6 lg:col-span-2">
              <p className="section-label">Rincian Komposisi Harga</p>
              <div className="space-y-1.5 text-sm">
                <Row label="Harga Material" value={formatIDR(result.komposisi.hargaMaterial)} />
                <Row label="Upah" value={formatIDR(result.komposisi.upah)} />
                <Row
                  label="Tingkat Kesulitan"
                  value={formatIDR(result.komposisi.tingkatKesulitan)}
                />
                <Row label="Material Bantu" value={formatIDR(result.komposisi.materialBantu)} />
                <Row label="Assesoris" value={formatIDR(result.komposisi.assesoris)} />
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between border-b border-navy/5 py-1.5 last:border-0">
      <span className="text-navy/70">{label}</span>
      <span className="font-semibold text-navy">{value}</span>
    </div>
  );
}

/* ============================================================
   Panel Admin
   ============================================================ */

function AdminSettingsPanel({
  type,
  settings,
  setSettings,
  onSave,
  saving,
  saveMsg,
}: {
  type: CalcType;
  settings: CalcSettings;
  setSettings: (s: CalcSettings) => void;
  onSave: () => void;
  saving: boolean;
  saveMsg: string;
}) {
  const upd = (key: NumericSettingKey) => (v: number) =>
    setSettings({ ...settings, [key]: v });

  const isLainnya = type === "lainnya";

  return (
    <div className="card mb-3 border-2 border-accent-yellow/40 p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Settings2 className="h-4 w-4 text-navy" />
          <p className="text-sm font-bold text-navy">Pengaturan Rumus & Harga Dasar (Admin)</p>
        </div>
        <div className="flex items-center gap-2">
          {saveMsg && <span className="text-xs text-navy/60">{saveMsg}</span>}
          <button onClick={onSave} disabled={saving} className="btn-primary !py-1.5 !px-3 text-xs">
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            Simpan ke Google Sheet
          </button>
        </div>
      </div>

      <div className="grid gap-x-8 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
        <MiniField
          label="Harga Plat Besi"
          unit="/kg"
          value={settings.hargaPlatBesi}
          onChange={upd("hargaPlatBesi")}
        />
        <MiniField
          label="Massa Jenis Plat"
          unit="kg/m³"
          value={settings.massaJenisPlat}
          onChange={upd("massaJenisPlat")}
        />
        <MiniField
          label="Safety Factor"
          unit="x"
          value={settings.safetyFactor}
          onChange={upd("safetyFactor")}
          step={0.1}
          recommendations={SAFETY_FACTOR_RECOMMENDATIONS}
        />

        {/* Parameter di bawah ini berlaku global untuk tipe selain "Lainnya".
            Untuk "Lainnya", semuanya diatur per range di blok di bawah. */}
        {!isLainnya && (
          <>
            <MiniField
              label="Faktor Kali Pengaku"
              unit="x"
              value={settings.faktorKaliPengaku}
              onChange={upd("faktorKaliPengaku")}
              step={0.1}
              recommendations={FAKTOR_KALI_PENGAKU_RECOMMENDATIONS}
            />
            <MiniField
              label="Skala (Tingkat Kesulitan)"
              unit="%"
              value={settings.skala}
              onChange={upd("skala")}
            />
            <MiniField
              label="Kali Harga Material Besi"
              unit="x"
              value={settings.kaliMaterial}
              onChange={upd("kaliMaterial")}
              step={0.05}
            />
          </>
        )}

        <MiniField
          label="Bunga Diskonto"
          unit="%"
          value={settings.bungaDiskonto}
          onChange={upd("bungaDiskonto")}
        />
        <MiniField
          label="Lama Diskonto"
          unit="Hari"
          value={settings.lamaDiskonto}
          onChange={upd("lamaDiskonto")}
        />

        {!isLainnya && (
          <>
            <MiniField
              label="Konstanta Upah"
              unit="x"
              value={settings.upahMultiplier}
              onChange={upd("upahMultiplier")}
              step={0.05}
            />
            <MiniField
              label="Konstanta Assesoris"
              unit="x"
              value={settings.assesorisMultiplier}
              onChange={upd("assesorisMultiplier")}
              step={0.05}
            />
          </>
        )}

        <MiniField
          label="Faktor Luar Jawa"
          unit="x"
          value={settings.luarJawaMultiplier}
          onChange={upd("luarJawaMultiplier")}
          step={0.05}
        />
      </div>

      {/* ============ Khusus menu "Lainnya": pengaturan per range ============ */}
      {isLainnya &&
        LAINNYA_GROUPS.map((g) => (
          <div key={g}>
            <p className="mb-1 mt-5 text-[11px] font-bold uppercase tracking-wide text-navy/50">
              {LAINNYA_GROUP_LABELS[g]}
            </p>
            <div className="grid gap-x-8 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
              <MiniField
                label="Faktor Kali Pengaku"
                unit="x"
                value={settings[lainnyaKey("faktorPengaku", g)] ?? 0}
                onChange={upd(lainnyaKey("faktorPengaku", g))}
                step={0.1}
              />
              <MiniField
                label="Konstanta Upah"
                unit="x"
                value={settings[lainnyaKey("upah", g)] ?? 0}
                onChange={upd(lainnyaKey("upah", g))}
                step={0.05}
              />
              <MiniField
                label="Skala (Tingkat Kesulitan)"
                unit="%"
                value={settings[lainnyaKey("skala", g)] ?? 0}
                onChange={upd(lainnyaKey("skala", g))}
              />
              <MiniField
                label="Kali Harga Material Besi"
                unit="x"
                value={settings[lainnyaKey("kaliMaterial", g)] ?? 0}
                onChange={upd(lainnyaKey("kaliMaterial", g))}
                step={0.05}
              />
              <MiniField
                label="Konstanta Assesoris"
                unit="x"
                value={settings[lainnyaKey("assesoris", g)] ?? 0}
                onChange={upd(lainnyaKey("assesoris", g))}
                step={0.05}
              />
            </div>
          </div>
        ))}
    </div>
  );
}

function MiniField({
  label,
  unit,
  value,
  onChange,
  step = 1,
  recommendations,
}: {
  label: string;
  unit: string;
  value: number;
  onChange: (v: number) => void;
  step?: number;
  recommendations?: Recommendation[];
}) {
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const showPopup = open || pinned;

  // Local text state — sama seperti FieldInput
  const [text, setText] = useState<string>(String(value));
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!showPopup) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setPinned(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showPopup]);

  // Saat value prop berubah dari luar (mis. setelah save / load), sinkronkan text
  useEffect(() => {
    if (!dirty) setText(String(value));
  }, [value, dirty]);

  const handleFocus = () => {
    setDirty(false);
    setText("");
  };

  const handleBlur = () => {
    if (!dirty) {
      setText(String(value));
    } else if (text === "" || text === "-" || text === ".") {
      setText("0");
      onChange(0);
    } else {
      setText(String(value));
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setText(raw);
    setDirty(true);
    const parsed = raw === "" || raw === "-" || raw === "." ? 0 : parseFloat(raw);
    onChange(Number.isFinite(parsed) ? parsed : 0);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const container = e.currentTarget.closest("main") || document;
    const focusable = Array.from(
      container.querySelectorAll<HTMLInputElement>(
        'input[type="number"]:not(:disabled)'
      )
    );
    const idx = focusable.indexOf(e.currentTarget);
    if (idx > -1 && idx < focusable.length - 1) {
      focusable[idx + 1].focus();
      focusable[idx + 1].select();
    } else {
      e.currentTarget.blur();
    }
  };

  const handleSelectRecommendation = (v: number) => {
    setDirty(true);
    setText(String(v));
    onChange(v);
    setPinned(false);
    setOpen(false);
  };

  return (
    <div
      ref={containerRef}
      className="relative flex items-center justify-between gap-3 py-1.5"
      onMouseLeave={() => setOpen(false)}
    >
      <label className="flex items-center gap-1 text-xs text-navy/70">
        {label}
        {recommendations && (
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => {
              e.preventDefault();
              setPinned((s) => !s);
            }}
            className="cursor-pointer rounded-full p-0.5 text-navy/30 transition hover:text-accent-yellow focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-yellow/50"
            aria-label={`Lihat rekomendasi ${label}`}
          >
            <Info className="h-3.5 w-3.5" />
          </button>
        )}
      </label>
      <div
        className="flex w-32 shrink-0 items-stretch overflow-hidden rounded-lg border border-navy/15 bg-white transition focus-within:border-accent-yellow focus-within:ring-2 focus-within:ring-accent-yellow/40"
        onMouseEnter={() => recommendations && setOpen(true)}
      >
        <input
          type="number"
          step={step}
          value={text}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          className="w-full min-w-0 border-0 bg-transparent px-2.5 py-1.5 text-right text-xs text-navy outline-none"
        />
        <span className="flex w-12 shrink-0 select-none items-center justify-center bg-navy/5 text-[9px] font-bold text-navy/50">
          {unit}
        </span>
      </div>

      {recommendations && showPopup && (
        <RecommendationPopup
          title={`Rekomendasi ${label}`}
          items={recommendations}
          onSelect={handleSelectRecommendation}
        />
      )}
    </div>
  );
}