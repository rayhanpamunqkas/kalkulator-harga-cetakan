import type { CalculatorConfig } from "./calculatorConfigs";
import type { CalcSettings } from "./sheets";

export type CustomMenu = {
  id: string;
  label: string;
  image?: string;
  params: { key: string; label: string; unit: string }[];
  formulas: Record<string, string>;
};

/** Dihitung berurutan: tiap rumus boleh memakai hasil rumus di atasnya. */
export const FORMULA_STEPS = [
  ["luasDinding", "Luasan basah dinding (m²)", "2*(tinggi*panjang*2) + lebar*panjang*2"],
  ["luasBed", "Luasan basah bed (m²)", "lebar*panjang"],
  ["tebalPlatBed", "Tebal plat bed (mm)", "tinggiBed*50"],
  ["hargaMaterial", "Harga material", "(tebalPlat/1000*luasDinding*(1+faktorKaliPengaku) + tebalPlatBed/1000*luasBed) * hargaPlatBesi * massaJenisPlat"],
  ["upah", "Upah", "hargaMaterial * upahMultiplier"],
  ["tingkatKesulitan", "Tingkat kesulitan", "upah * skala/100"],
  ["materialBantu", "Material bantu", "hargaMaterial * kaliMaterial"],
  ["assesoris", "Assesoris", "hargaMaterial * assesorisMultiplier"],
  ["totalJawa", "Total harga Jawa", "(hargaMaterial+upah+tingkatKesulitan+materialBantu+assesoris) * safetyFactor * (1 + lamaDiskonto/360*bungaDiskonto/100)"],
  ["totalLuarJawa", "Total harga luar Jawa", "totalJawa * luarJawaMultiplier"],
] as const;

export const SETTING_VARS = [
  "hargaPlatBesi", "hargaProfilBaja", "massaJenisPlat", "upahMultiplier", "assesorisMultiplier",
  "luarJawaMultiplier", "skala", "kaliMaterial", "safetyFactor", "faktorKaliPengaku",
  "bungaDiskonto", "lamaDiskonto",
] as const;

const FUNCS: Record<string, (...a: number[]) => number> = {
  sqrt: Math.sqrt, abs: Math.abs, min: Math.min, max: Math.max,
  ceil: Math.ceil, floor: Math.floor, round: Math.round,
};

type Vars = Record<string, number>;

/** Parser aritmetika sederhana (tanpa eval). Desimal memakai titik. */
export function evaluate(src: string, vars: Vars): number {
  const tokens = src.match(/\d+(\.\d+)?|[A-Za-z_]\w*|\S/g) ?? [];
  let i = 0;
  const eat = (t: string) => tokens[i] === t && ++i > 0;
  const need = (t: string) => {
    if (!eat(t)) throw new Error(`Diharapkan "${t}"`);
  };
  const expr = (): number => {
    let v = term();
    for (;;) {
      if (eat("+")) v += term();
      else if (eat("-")) v -= term();
      else return v;
    }
  };
  const term = (): number => {
    let v = unary();
    for (;;) {
      if (eat("*")) v *= unary();
      else if (eat("/")) v /= unary();
      else return v;
    }
  };
  const unary = (): number => (eat("-") ? -unary() : power());
  const power = (): number => {
    const v = primary();
    return eat("^") ? v ** unary() : v;
  };
  const primary = (): number => {
    const t = tokens[i++];
    if (t === undefined) throw new Error("Rumus belum lengkap");
    if (/^\d/.test(t)) return Number(t);
    if (t === "(") {
      const v = expr();
      need(")");
      return v;
    }
    if (Object.hasOwn(FUNCS, t)) {
      need("(");
      const args = [expr()];
      while (eat(",")) args.push(expr());
      need(")");
      return FUNCS[t](...args);
    }
    if (Object.hasOwn(vars, t)) return vars[t];
    throw new Error(`"${t}" tidak dikenal`);
  };
  const result = expr();
  if (i < tokens.length) throw new Error(`Tidak bisa membaca "${tokens[i]}" (desimal pakai titik)`);
  return result;
}

export function computeCustom(menu: CustomMenu, inputs: Vars, settings: CalcSettings) {
  const vars: Vars = {};
  for (const k of SETTING_VARS) vars[k] = Number(settings[k]) || 0;
  for (const p of menu.params) vars[p.key] = inputs[p.key] || 0;
  for (const [key, label] of FORMULA_STEPS) {
    try {
      vars[key] = evaluate(menu.formulas[key] ?? "", vars);
      if (!Number.isFinite(vars[key])) throw new Error("hasil tidak valid (cek pembagian dengan nol)");
    } catch (e) {
      throw new Error(`${label}: ${(e as Error).message}`);
    }
  }
  const r = (k: string) => Math.round(vars[k] * 100) / 100;
  return {
    dinding: { luasanBasahDinding: r("luasDinding") },
    bed: { luasanBasahBed: r("luasBed"), tebalPlatBed: r("tebalPlatBed") },
    komposisi: {
      hargaMaterial: r("hargaMaterial"), upah: r("upah"), tingkatKesulitan: r("tingkatKesulitan"),
      materialBantu: r("materialBantu"), assesoris: r("assesoris"),
    },
    totalJawa: r("totalJawa"),
    totalLuarJawa: r("totalLuarJawa"),
  };
}

/** Mengembalikan pesan kesalahan, atau null jika menu valid. */
export function validateMenu(m: CustomMenu): string | null {
  if (!m?.label?.trim()) return "Nama cetakan wajib diisi";
  if (!m.params?.length) return "Tambahkan minimal satu parameter";
  const used = new Set<string>([...SETTING_VARS, ...FORMULA_STEPS.map((s) => s[0]), ...Object.keys(FUNCS)]);
  const vars: Vars = {};
  for (const k of SETTING_VARS) vars[k] = 1;
  for (const p of m.params) {
    if (!/^[A-Za-z_]\w*$/.test(p.key)) return `Kode "${p.key}" hanya boleh huruf, angka, _ (tanpa spasi)`;
    if (used.has(p.key)) return `Kode "${p.key}" ganda atau sudah dipakai sistem`;
    used.add(p.key);
    vars[p.key] = 1;
  }
  for (const [key, label] of FORMULA_STEPS) {
    try {
      evaluate(m.formulas?.[key] ?? "", vars); // cek penulisan saja
    } catch (e) {
      return `${label}: ${(e as Error).message}`;
    }
    vars[key] = 1;
  }
  return null;
}

export const toConfig = (m: CustomMenu): CalculatorConfig => ({
  type: m.id as CalculatorConfig["type"],
  title: m.label,
  fieldsUser: m.params.map((p) => ({ ...p, section: "utama", fixedLabel: true })),
  fieldsAdminExtra: [],
  compute: (inp, s) => computeCustom(m, inp, s),
});