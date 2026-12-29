/**
 * Pengaturan khusus menu "Lainnya".
 * File ini aman dipakai di client maupun server (tidak mengimpor googleapis).
 *
 * Tiap range punya 5 parameter yang bisa diatur admin:
 *   faktorPengaku, upah, skala, kaliMaterial, assesoris
 * Range 3 & 4 dibagi lagi: Standar / NonStandar.
 */

export const LAINNYA_PARAMS = [
  "faktorPengaku",
  "upah",
  "skala",
  "kaliMaterial",
  "assesoris",
] as const;

export const LAINNYA_GROUPS = [
  "R1",
  "R2",
  "R3Standar",
  "R3NonStandar",
  "R4Standar",
  "R4NonStandar",
] as const;

export type LainnyaParam = (typeof LAINNYA_PARAMS)[number];
export type LainnyaGroup = (typeof LAINNYA_GROUPS)[number];
export type LainnyaKey = `${LainnyaParam}${LainnyaGroup}`;
export type LainnyaSettings = Partial<Record<LainnyaKey, number>>;

export const lainnyaKey = (p: LainnyaParam, g: LainnyaGroup): LainnyaKey =>
  `${p}${g}` as LainnyaKey;

/**
 * Urutan key = urutan kolom di sheet "Settings", mulai kolom N sampai AQ:
 * R1 (N..R) | R2 (S..W) | R3Standar (X..AB) | R3NonStandar (AC..AG)
 * | R4Standar (AH..AL) | R4NonStandar (AM..AQ)
 * dengan urutan param di tiap blok: faktorPengaku, upah, skala, kaliMaterial, assesoris.
 */
export const LAINNYA_KEYS: LainnyaKey[] = LAINNYA_GROUPS.flatMap((g) =>
  LAINNYA_PARAMS.map((p) => lainnyaKey(p, g))
);

/** Default sesuai spreadsheet awal. */
export const LAINNYA_DEFAULTS: Record<LainnyaParam, number> = {
  faktorPengaku: 0.5,
  upah: 0.3,
  skala: 40,
  kaliMaterial: 0.5,
  assesoris: 0.3,
};

export const LAINNYA_DEFAULT_VALUES: Record<LainnyaKey, number> = Object.fromEntries(
  LAINNYA_GROUPS.flatMap((g) =>
    LAINNYA_PARAMS.map((p) => [lainnyaKey(p, g), LAINNYA_DEFAULTS[p]])
  )
) as Record<LainnyaKey, number>;

export const LAINNYA_GROUP_LABELS: Record<LainnyaGroup, string> = {
  R1: "Range 1 (0–30 m²)",
  R2: "Range 2 (31–60 m²)",
  R3Standar: "Range 3 (61–100 m²) — Standar",
  R3NonStandar: "Range 3 (61–100 m²) — Non Standar",
  R4Standar: "Range 4 (>100 m²) — Standar",
  R4NonStandar: "Range 4 (>100 m²) — Non Standar",
};

/** Tentukan grup pengaturan berdasarkan luasan basah (m²) & model produk. */
export function lainnyaGroupFor(luasanBasah: number, nonStandar: boolean): LainnyaGroup {
  if (luasanBasah <= 30) return "R1";
  if (luasanBasah <= 60) return "R2";
  if (luasanBasah <= 100) return nonStandar ? "R3NonStandar" : "R3Standar";
  return nonStandar ? "R4NonStandar" : "R4Standar";
}