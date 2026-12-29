import type { CalcSettings } from "./sheets";
import {
  LAINNYA_DEFAULTS,
  lainnyaGroupFor,
  lainnyaKey,
  type LainnyaParam,
} from "./lainnyaSettings";

export type FieldDef = {
  key: string;
  label: string;
  unit: string;
  section: "dinding" | "bed" | "komposisi" | "utama";
  defaultValue?: number;
  linkedFrom?: string; // jika nilai diambil dari field lain (readOnly di UI)
  fixedLabel?: boolean; // true = label ditampilkan apa adanya
};

export type CalcType =
  | "u-ditch"
  | "box-culvert"
  | "full-half-slab"
  | "sepatu-pancang"
  | "marine-hexagon"
  | "square-piles"
  | "lainnya";

export type ComputeResult = {
  dinding?: Record<string, number>;
  bed?: Record<string, number>;
  komposisi: {
    hargaMaterial: number;
    upah: number;
    tingkatKesulitan: number;
    materialBantu: number;
    assesoris: number;
  };
  totalJawa: number;
  totalLuarJawa: number;
};

export type CalculatorConfig = {
  type: CalcType;
  title: string;
  fieldsUser: FieldDef[];
  fieldsAdminExtra: FieldDef[];
  compute: (inputs: Record<string, number>, settings: CalcSettings) => ComputeResult;
};

const round = (n: number) => (Number.isFinite(n) ? Math.round(n * 100) / 100 : 0);

const diskontoFactor = (lamaDiskonto: number, bungaDiskonto: number) =>
  1 + (lamaDiskonto / 360) * (bungaDiskonto / 100);

/* ============================== 1. U DITCH ============================== */

const uDitch: CalculatorConfig = {
  type: "u-ditch",
  title: "U Ditch",
  fieldsUser: [
    { key: "tebalPlat", label: "Tebal Plat", unit: "mm", section: "dinding" },
    { key: "tinggiKaki", label: "Tinggi Kaki (H)", unit: "m", section: "dinding" },
    { key: "lebar", label: "Lebar (W)", unit: "m", section: "dinding" },
    { key: "panjangSpan", label: "Panjang Span (L)", unit: "m", section: "dinding" },

    { key: "tebalPlatBed", label: "Tebal Plat Bed", unit: "mm", section: "bed", linkedFrom: "__formula__" },
    { key: "tinggiKakiBed", label: "Tinggi Kaki Bed (H)", unit: "m", section: "bed" },
    { key: "lebarBed", label: "Lebar (W)", unit: "m", section: "bed", linkedFrom: "lebar" },
    { key: "panjangSpanBed", label: "Panjang Span (L)", unit: "m", section: "bed", linkedFrom: "panjangSpan" },
    // hargaPlatBesi, safetyFactor, faktorKaliPengaku, bungaDiskonto, lamaDiskonto
    // sudah dipindah ke pengaturan admin (lib/sheets.ts CalcSettings).
  ],
  fieldsAdminExtra: [],
  compute: (inp, s) => {
    const H = inp.tinggiKaki || 0, W = inp.lebar || 0, L = inp.panjangSpan || 0;
    const Hbed = inp.tinggiKakiBed || 0, Wbed = inp.lebar || 0, Lbed = inp.panjangSpan || 0;
    const t = (inp.tebalPlat || 0) / 1000;
    const tebalPlatBedMm = Hbed * 50;
    const tBed = tebalPlatBedMm / 1000;
    const hargaPlatBesi = s.hargaPlatBesi || 0;

    const luasDinding = 2 * (H * L * 2) + W * L * 2;
    const luasBed =
      Wbed * Lbed +
      (1 + Lbed / 0.6) * Hbed * Lbed +
      1 + (Wbed / 0.5) * Hbed * Wbed;

    const hargaMaterialDinding = t * luasDinding * hargaPlatBesi * s.massaJenisPlat;
    const hargaMaterialBed = tBed * luasBed * hargaPlatBesi * s.massaJenisPlat;
    const hargaMaterial =
      hargaMaterialDinding + hargaMaterialBed + (s.faktorKaliPengaku || 0) * hargaMaterialDinding;

    const upah = hargaMaterial * s.upahMultiplier;
    const tingkatKesulitan = upah * ((s.skala || 0) / 100);
    const materialBantu = hargaMaterial * (s.kaliMaterial || 0);
    const assesoris = hargaMaterial * s.assesorisMultiplier;

    const totalJawa =
      (hargaMaterial + upah + tingkatKesulitan + materialBantu + assesoris) *
      (s.safetyFactor || 0) *
      diskontoFactor(s.lamaDiskonto || 0, s.bungaDiskonto || 0);
    const totalLuarJawa = totalJawa * s.luarJawaMultiplier;

    return {
      dinding: { luasanBasahDinding: round(luasDinding) },
      bed: { tebalPlatBed: round(tebalPlatBedMm), luasanBasahBed: round(luasBed) },
      komposisi: {
        hargaMaterial: round(hargaMaterial),
        upah: round(upah),
        tingkatKesulitan: round(tingkatKesulitan),
        materialBantu: round(materialBantu),
        assesoris: round(assesoris),
      },
      totalJawa: round(totalJawa),
      totalLuarJawa: round(totalLuarJawa),
    };
  },
};

/* ============================ 2. BOX CULVERT ============================ */

const boxCulvert: CalculatorConfig = {
  type: "box-culvert",
  title: "Box Culvert",
  fieldsUser: [
    { key: "tebalPlat", label: "Tebal Plat", unit: "mm", section: "dinding" },
    { key: "tinggiKaki", label: "Tinggi Kaki (H)", unit: "m", section: "dinding" },
    { key: "lebar", label: "Lebar (W)", unit: "m", section: "dinding" },
    { key: "panjangSpan", label: "Panjang Span (L)", unit: "m", section: "dinding" },
    { key: "tebal", label: "Tebal", unit: "m", section: "dinding" },

    { key: "tebalPlatBed", label: "Tebal Plat Bed", unit: "mm", section: "bed", linkedFrom: "__formula__" },
    { key: "tinggiKakiBed", label: "Tinggi Kaki Bed (H)", unit: "m", section: "bed" },
    { key: "lebarBed", label: "Lebar Bed (W)", unit: "m", section: "bed", linkedFrom: "__formula__" },
    { key: "panjangSpanBed", label: "Panjang Span Bed (L)", unit: "m", section: "bed", linkedFrom: "__formula__" },
  ],
  fieldsAdminExtra: [],
  compute: (inp, s) => {
    const H = inp.tinggiKaki || 0, W = inp.lebar || 0, L = inp.panjangSpan || 0, tebal = inp.tebal || 0;
    const Wbed = W + tebal * 2;
    const Lbed = L + tebal * 2;
    const Hbed = inp.tinggiKakiBed || 0;
    const t = (inp.tebalPlat || 0) / 1000;
    const tebalPlatBedMm = Hbed * 50;
    const tBed = tebalPlatBedMm / 1000;
    const hargaPlatBesi = s.hargaPlatBesi || 0;

    const luasDinding =
      (W * H * 2 + L * H * 2) + ((W + tebal) * H * 2 + (L + tebal) * H * 2);
    const luasBed =
      Wbed * Lbed + (1 + Lbed / 0.6) * Hbed * Lbed + 1 + (Wbed / 0.5) * Hbed * Wbed;

    const hargaMaterialDinding = t * luasDinding * hargaPlatBesi * s.massaJenisPlat;
    const hargaMaterialBed = tBed * luasBed * hargaPlatBesi * s.massaJenisPlat;
    const hargaMaterial =
      hargaMaterialDinding + (s.faktorKaliPengaku || 0) * hargaMaterialDinding + hargaMaterialBed;

    const upah = hargaMaterial * s.upahMultiplier;
    const tingkatKesulitan = upah * ((s.skala || 0) / 100);
    const materialBantu = hargaMaterial * (s.kaliMaterial || 0);
    const assesoris = hargaMaterial * s.assesorisMultiplier;

    const totalJawa =
      (hargaMaterial + upah + tingkatKesulitan + materialBantu + assesoris) *
      (s.safetyFactor || 0) *
      diskontoFactor(s.lamaDiskonto || 0, s.bungaDiskonto || 0);
    const totalLuarJawa = totalJawa * s.luarJawaMultiplier;

    return {
      dinding: { luasanBasahDinding: round(luasDinding) },
      bed: {
        tebalPlatBed: round(tebalPlatBedMm),
        luasanBasahBed: round(luasBed),
        lebarBed: round(Wbed),
        panjangSpanBed: round(Lbed),
      },
      komposisi: {
        hargaMaterial: round(hargaMaterial),
        upah: round(upah),
        tingkatKesulitan: round(tingkatKesulitan),
        materialBantu: round(materialBantu),
        assesoris: round(assesoris),
      },
      totalJawa: round(totalJawa),
      totalLuarJawa: round(totalLuarJawa),
    };
  },
};

/* ========================== 3. FULL/HALF SLAB ========================== */

const fullHalfSlab: CalculatorConfig = {
  type: "full-half-slab",
  title: "Full/Half Slab",
  fieldsUser: [
    { key: "tebalPlat", label: "Tebal Plat", unit: "mm", section: "dinding" },
    { key: "tebal", label: "Tebal", unit: "m", section: "dinding" },
    { key: "lebar", label: "Lebar (W)", unit: "m", section: "dinding" },
    { key: "panjangSpan", label: "Panjang Span (L)", unit: "m", section: "dinding" },

    { key: "tebalPlatBed", label: "Tebal Plat Bed", unit: "mm", section: "bed" },
    { key: "tinggiKakiBed", label: "Tinggi Kaki Bed (H)", unit: "m", section: "bed" },
    { key: "lebarBed", label: "Lebar Bed (W)", unit: "m", section: "bed" },
    { key: "panjangSpanBedDisplay", label: "Panjang Span (L)", unit: "m", section: "bed", linkedFrom: "panjangSpan" },
  ],
  fieldsAdminExtra: [],
  compute: (inp, s) => {
    const tebal = inp.tebal || 0, W = inp.lebar || 0, L = inp.panjangSpan || 0;
    const Hbed = inp.tinggiKakiBed || 0;
    const Wbed = inp.lebarBed || 0;
    const t = (inp.tebalPlat || 0) / 1000;
    const tBed = (inp.tebalPlatBed || 0) / 1000;
    const hargaPlatBesi = s.hargaPlatBesi || 0;

    const luasDinding = tebal * W * 2 + tebal * L * 2;
    const luasBed = Wbed * L + (1 + L / 0.6) * Hbed * L + 1 + (Wbed / 0.5) * Hbed * Wbed;

    const hargaMaterialDinding = t * luasDinding * hargaPlatBesi * s.massaJenisPlat;
    const hargaMaterialBed = tBed * luasBed * hargaPlatBesi * s.massaJenisPlat;
    const hargaMaterial =
      hargaMaterialDinding + (s.faktorKaliPengaku || 0) * hargaMaterialDinding + hargaMaterialBed;

    const upah = hargaMaterial * s.upahMultiplier;
    const tingkatKesulitan = upah * ((s.skala || 0) / 100);
    const materialBantu = hargaMaterial * (s.kaliMaterial || 0);
    const assesoris = hargaMaterial * s.assesorisMultiplier;

    const totalJawa =
      (hargaMaterial + upah + tingkatKesulitan + materialBantu + assesoris) *
      (s.safetyFactor || 0) *
      diskontoFactor(s.lamaDiskonto || 0, s.bungaDiskonto || 0);
    const totalLuarJawa = totalJawa * s.luarJawaMultiplier;

    return {
      dinding: { luasanBasahDinding: round(luasDinding) },
      bed: { luasanBasahBed: round(luasBed) },
      komposisi: {
        hargaMaterial: round(hargaMaterial),
        upah: round(upah),
        tingkatKesulitan: round(tingkatKesulitan),
        materialBantu: round(materialBantu),
        assesoris: round(assesoris),
      },
      totalJawa: round(totalJawa),
      totalLuarJawa: round(totalLuarJawa),
    };
  },
};

/* ========================== 4. SEPATU PANCANG ========================== */

const sepatuPancang: CalculatorConfig = {
  type: "sepatu-pancang",
  title: "Sepatu Pancang",
  fieldsUser: [
    { key: "tebalPlat", label: "Tebal Plat", unit: "mm", section: "dinding" },
    { key: "tinggi", label: "Tinggi", unit: "m", section: "dinding" },
    { key: "diameter", label: "Diameter", unit: "m", section: "dinding" },
  ],
  fieldsAdminExtra: [],
  compute: (inp, s) => {
    const tinggi = inp.tinggi || 0, diameter = inp.diameter || 0;
    const t = (inp.tebalPlat || 0) / 1000;
    const hargaPlatBesi = s.hargaPlatBesi || 0;
    const selimut = Math.sqrt(tinggi ** 2 + (diameter / 2) ** 2);
    const luasDinding = tinggi * diameter * 2 + tinggi * selimut * 2;

    const hargaMaterialDinding = t * luasDinding * hargaPlatBesi * s.massaJenisPlat;
    const hargaMaterial = hargaMaterialDinding + (s.faktorKaliPengaku || 0) * hargaMaterialDinding;

    const upah = hargaMaterial * s.upahMultiplier;
    const tingkatKesulitan = upah * ((s.skala || 0) / 100);
    const materialBantu = hargaMaterial * (s.kaliMaterial || 0);
    const assesoris = hargaMaterial * s.assesorisMultiplier;

    const totalJawa =
      (hargaMaterial + upah + tingkatKesulitan + materialBantu + assesoris) *
      (s.safetyFactor || 0) *
      diskontoFactor(s.lamaDiskonto || 0, s.bungaDiskonto || 0);
    const totalLuarJawa = totalJawa * s.luarJawaMultiplier;

    return {
      dinding: { luasanBasahDinding: round(luasDinding), selimut: round(selimut) },
      komposisi: {
        hargaMaterial: round(hargaMaterial),
        upah: round(upah),
        tingkatKesulitan: round(tingkatKesulitan),
        materialBantu: round(materialBantu),
        assesoris: round(assesoris),
      },
      totalJawa: round(totalJawa),
      totalLuarJawa: round(totalLuarJawa),
    };
  },
};

/* ========================== 5. MARINE-HEXAGON ========================== */

const marineHexagon: CalculatorConfig = {
  type: "marine-hexagon",
  title: "Marine-Hexagon",
  fieldsUser: [
    { key: "tebalPlat", label: "Tebal Plat", unit: "mm", section: "utama" },
    { key: "tinggi", label: "Tinggi", unit: "m", section: "utama" },
    { key: "panjangSisi", label: "Panjang Sisi Segi 6 (s)", unit: "m", section: "utama" },
    { key: "jumlahPrisma", label: "Jumlah Prisma", unit: "buah", section: "utama" },
  ],
  fieldsAdminExtra: [],
  compute: (inp, s) => {
    const sSisi = inp.panjangSisi || 0, tinggi = inp.tinggi || 0, jumlahPrisma = inp.jumlahPrisma || 0;
    const t = (inp.tebalPlat || 0) / 1000;
    const hargaPlatBesi = s.hargaPlatBesi || 0;

    const luasAlas = sSisi ** 2;
    const luasBasah = 2 * luasAlas + sSisi * (tinggi / 2) * 4.5 * jumlahPrisma;

    const hargaMaterialDasar = t * luasBasah * hargaPlatBesi * s.massaJenisPlat;
    const hargaMaterial = hargaMaterialDasar + (s.faktorKaliPengaku || 0) * hargaMaterialDasar;

    const upah = hargaMaterial * s.upahMultiplier;
    const tingkatKesulitan = upah * ((s.skala || 0) / 100);
    const materialBantu = hargaMaterial * (s.kaliMaterial || 0);
    const assesoris = hargaMaterial * s.assesorisMultiplier;

    const totalJawa =
      (hargaMaterial + upah + tingkatKesulitan + materialBantu + assesoris) *
      (s.safetyFactor || 0) *
      diskontoFactor(s.lamaDiskonto || 0, s.bungaDiskonto || 0);
    const totalLuarJawa = totalJawa * s.luarJawaMultiplier;

    return {
      dinding: { luasAlas: round(luasAlas), luasanBasahDinding: round(luasBasah) },
      komposisi: {
        hargaMaterial: round(hargaMaterial),
        upah: round(upah),
        tingkatKesulitan: round(tingkatKesulitan),
        materialBantu: round(materialBantu),
        assesoris: round(assesoris),
      },
      totalJawa: round(totalJawa),
      totalLuarJawa: round(totalLuarJawa),
    };
  },
};

/* ============================ 6. SQUARE PILES ============================ */

const squarePiles: CalculatorConfig = {
  type: "square-piles",
  title: "Square Piles",
  fieldsUser: [
    { key: "tebalPlat", label: "Tebal Plat Dinding (t1)", unit: "mm", section: "dinding", fixedLabel: true },
    { key: "tinggiKaki", label: "Tinggi Dinding (H1)", unit: "m", section: "dinding", fixedLabel: true },
    { key: "lebar", label: "Lebar Dinding (W1)", unit: "m", section: "dinding", fixedLabel: true },
    { key: "panjangSpan", label: "Panjang Span Dinding (L)", unit: "m", section: "dinding", fixedLabel: true },

    // t2 = tinggi bed (H2) x 50 (otomatis); lebar bed = lebar dinding (otomatis);
    // panjang span bed = panjang span dinding (otomatis). Tinggi Bed (H2) TETAP
    // input manual user (tidak linkedFrom apa pun) — sebelumnya salah ditandai
    // "__formula__" sehingga kolomnya ter-disable dan macet di 0.
    { key: "tebalPlatBed", label: "Tebal Plat Bed (t2)", unit: "mm", section: "bed", linkedFrom: "__formula__", fixedLabel: true },
    { key: "tinggiKakiBed", label: "Tinggi Bed (H2)", unit: "m", section: "bed", fixedLabel: true },
    { key: "lebarBed", label: "Lebar Bed (W2)", unit: "m", section: "bed", linkedFrom: "__formula__", fixedLabel: true },
    { key: "panjangSpanBed", label: "Panjang Span Bed (L)", unit: "m", section: "bed", linkedFrom: "panjangSpan", fixedLabel: true },
  ],
  fieldsAdminExtra: [],
  compute: (inp, s) => {
    const H1 = inp.tinggiKaki || 0, W1 = inp.lebar || 0, L = inp.panjangSpan || 0;
    const H2 = inp.tinggiKakiBed || 0, W2 = inp.lebarBed || 0;
    const Lbed = L; // panjang span bed = panjang span dinding
    const t1 = (inp.tebalPlat || 0) / 1000;
    const tebalPlatBedMm = H2 * 50;
    const t2 = tebalPlatBedMm / 1000;
    const hargaPlatBesi = s.hargaPlatBesi || 0;

    // luasan basah dinding = 4*(H1*L) + 4*(H1*W1)
    const luasDinding = 4 * (H1 * L) + 4 * (H1 * W1);
    // luasan basah bed = 2*(lebar bed x panjang span bed)
    const luasBed = 2 * (W2 * Lbed);

    const hargaMaterialDinding = t1 * luasDinding * hargaPlatBesi * s.massaJenisPlat;
    const hargaMaterialBed = t2 * luasBed * hargaPlatBesi * s.massaJenisPlat;
    const hargaMaterial =
      hargaMaterialDinding + hargaMaterialBed + (s.faktorKaliPengaku || 0) * hargaMaterialDinding;

    const upah = hargaMaterial * s.upahMultiplier;
    const tingkatKesulitan = upah * ((s.skala || 0) / 100);
    const materialBantu = hargaMaterial * (s.kaliMaterial || 0);
    const assesoris = hargaMaterial * s.assesorisMultiplier;

    const totalJawa =
      (hargaMaterial + upah + tingkatKesulitan + materialBantu + assesoris) *
      (s.safetyFactor || 0) *
      diskontoFactor(s.lamaDiskonto || 0, s.bungaDiskonto || 0);
    const totalLuarJawa = totalJawa * s.luarJawaMultiplier;

    return {
      dinding: { luasanBasahDinding: round(luasDinding) },
      bed: { tebalPlatBed: round(tebalPlatBedMm), luasanBasahBed: round(luasBed) },
      komposisi: {
        hargaMaterial: round(hargaMaterial),
        upah: round(upah),
        tingkatKesulitan: round(tingkatKesulitan),
        materialBantu: round(materialBantu),
        assesoris: round(assesoris),
      },
      totalJawa: round(totalJawa),
      totalLuarJawa: round(totalLuarJawa),
    };
  },
};

/* =============================== 7. LAINNYA =============================== */
/**
 * Rumus (sesuai spreadsheet):
 *   hargaMaterial    = (t x A x hargaPlat x massaJenis) x (1 + faktorPengaku)
 *   upah             = hargaMaterial x upah
 *   tingkatKesulitan = upah x skala%
 *   materialBantu    = hargaMaterial x kaliMaterial
 *   assesoris        = hargaMaterial x assesoris
 *   totalJawa        = (jumlah kelimanya) x safetyFactor x (1 + (lama/360) x bunga%)
 *   totalLuarJawa    = totalJawa x faktor luar Jawa
 *
 * faktorPengaku, upah, skala, kaliMaterial, assesoris diambil dari
 * pengaturan admin sesuai range luasan basah (A, m²):
 *   Range 1: A ≤ 30 | Range 2: 30 < A ≤ 60
 *   Range 3: 60 < A ≤ 100 | Range 4: A > 100
 * Range 3 & 4 punya set terpisah untuk Standar / Non Standar
 * (input `nonStandar`: 0 = Standar, 1 = Non Standar).
 */
const lainnya: CalculatorConfig = {
  type: "lainnya",
  title: "Lainnya",
  fieldsUser: [
    { key: "tebalPlat", label: "Tebal Plat", unit: "mm", section: "utama" },
    { key: "luasanBasah", label: "Luasan Basah", unit: "m2", section: "utama" },
  ],
  fieldsAdminExtra: [],
  compute: (inp, s) => {
    const A = inp.luasanBasah || 0;
    const t = (inp.tebalPlat || 0) / 1000;
    const nonStandar = (inp.nonStandar || 0) === 1;
    const hargaPlatBesi = s.hargaPlatBesi || 0;

    const group = lainnyaGroupFor(A, nonStandar);
    const pick = (p: LainnyaParam) => s[lainnyaKey(p, group)] ?? LAINNYA_DEFAULTS[p];

    const faktorPengaku = pick("faktorPengaku");
    const upahK = pick("upah");
    const skala = pick("skala");
    const kaliMaterial = pick("kaliMaterial");
    const assK = pick("assesoris");

    const hargaMaterialDasar = t * A * hargaPlatBesi * s.massaJenisPlat;
    const hargaMaterial = hargaMaterialDasar + faktorPengaku * hargaMaterialDasar;

    const upah = hargaMaterial * upahK;
    const tingkatKesulitan = upah * (skala / 100);
    const materialBantu = hargaMaterial * kaliMaterial;
    const assesoris = hargaMaterial * assK;

    const totalJawa =
      (hargaMaterial + upah + tingkatKesulitan + materialBantu + assesoris) *
      (s.safetyFactor || 0) *
      diskontoFactor(s.lamaDiskonto || 0, s.bungaDiskonto || 0);
    const totalLuarJawa = totalJawa * s.luarJawaMultiplier;

    return {
      komposisi: {
        hargaMaterial: round(hargaMaterial),
        upah: round(upah),
        tingkatKesulitan: round(tingkatKesulitan),
        materialBantu: round(materialBantu),
        assesoris: round(assesoris),
      },
      totalJawa: round(totalJawa),
      totalLuarJawa: round(totalLuarJawa),
    };
  },
};

export const CALCULATORS: Record<CalcType, CalculatorConfig> = {
  "u-ditch": uDitch,
  "box-culvert": boxCulvert,
  "full-half-slab": fullHalfSlab,
  "sepatu-pancang": sepatuPancang,
  "marine-hexagon": marineHexagon,
  "square-piles": squarePiles,
  lainnya: lainnya,
};

export const MENU_ITEMS: { type: CalcType; label: string; image?: string }[] = [
  { type: "u-ditch", label: "U Ditch", image: "/menu/u-ditch.png" },
  { type: "box-culvert", label: "Box Culvert", image: "/menu/box-culvert.png" },
  { type: "square-piles", label: "Square Piles", image: "/menu/square-piles.png" },
  { type: "full-half-slab", label: "Full/Half Slab", image: "/menu/full-half-slab.png" },
  { type: "sepatu-pancang", label: "Sepatu Pancang", image: "/menu/sepatu-pancang.png" },
  { type: "marine-hexagon", label: "Marine-Hexagon", image: "/menu/marine-hexagon.png" },
  { type: "lainnya", label: "Lainnya", image: "/menu/lainnya.png" },
];

// Default nilai konstanta upah/assesoris per tipe (dipakai saat admin belum
// pernah override di Google Sheet).
export const TYPE_DEFAULT_MULTIPLIERS: Record<CalcType, { upah: number; assesoris: number }> = {
  "u-ditch": { upah: 0.7, assesoris: 0.4 },
  "box-culvert": { upah: 0.3, assesoris: 0.4 },
  "full-half-slab": { upah: 0.3, assesoris: 0.4 },
  "sepatu-pancang": { upah: 0.4, assesoris: 0.5 },
  "marine-hexagon": { upah: 0.3, assesoris: 0.3 },
  "square-piles": { upah: 0, assesoris: 0 }, // TODO: isi setelah rumus ada
  lainnya: { upah: 0.3, assesoris: 0.3 },
};