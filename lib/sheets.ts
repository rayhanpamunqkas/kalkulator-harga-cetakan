import { google } from "googleapis";
import type { CustomMenu } from "./customMenu";
import {
  LAINNYA_DEFAULTS,
  LAINNYA_DEFAULT_VALUES,
  LAINNYA_KEYS,
  LAINNYA_PARAMS,
  type LainnyaSettings,
} from "./lainnyaSettings";

/**
 * ==============================================================
 *  INTEGRASI GOOGLE SHEETS
 * ==============================================================
 * Spreadsheet dipakai sebagai "database" untuk 2 hal:
 *
 * 1. Sheet "Users"  -> menyimpan akun (username, passwordHash, role, name, email)
 *    Kolom: A=username | B=passwordHash | C=role | D=name | E=email | F=photoURL
 *
 * 2. Sheet "Settings" -> menyimpan SEMUA parameter komposisi harga per
 *    jenis kalkulator (diatur admin lewat panel, berlaku untuk semua user)
 *    Kolom: A=type | B=hargaPlatBesi | C=hargaProfilBaja | D=massaJenisPlat
 *           | E=upahMultiplier | F=assesorisMultiplier | G=luarJawaMultiplier
 *           | H=skala | I=kaliMaterial | J=safetyFactor | K=faktorKaliPengaku
 *           | L=bungaDiskonto | M=lamaDiskonto
 *
 *    Kolom tambahan KHUSUS baris type "lainnya" (N s/d AQ), 6 blok x 5 kolom.
 *    Urutan tiap blok: faktorPengaku | upah | skala | kaliMaterial | assesoris
 *           N..R   = R1            (luasan basah 0–30 m²)
 *           S..W   = R2            (31–60 m²)
 *           X..AB  = R3Standar     (61–100 m²)
 *           AC..AG = R3NonStandar
 *           AH..AL = R4Standar     (>100 m²)
 *           AM..AQ = R4NonStandar
 *
 * Buat 1 Google Spreadsheet baru, buat 2 sheet/tab dengan nama persis
 * "Users" dan "Settings", lalu isi baris header sesuai kolom di atas.
 * Share spreadsheet tsb ke email service-account (lihat .env.local.example)
 * dengan akses "Editor".
 * ==============================================================
 */

function getAuth() {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const key = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n");

  if (!email || !key) {
    throw new Error(
      "Kredensial Google Sheets belum diset. Lengkapi GOOGLE_SERVICE_ACCOUNT_EMAIL & GOOGLE_PRIVATE_KEY di .env.local"
    );
  }

  return new google.auth.JWT({
    email,
    key,
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });
}

function getSheetsClient() {
  const auth = getAuth();
  return google.sheets({ version: "v4", auth });
}

const SHEET_ID = () => {
  const id = process.env.GOOGLE_SHEET_ID;
  if (!id) throw new Error("GOOGLE_SHEET_ID belum diset di .env.local");
  return id;
};

/* ---------------------------- USERS ---------------------------- */

export type SheetUser = {
  row: number; // nomor baris di sheet (untuk update), 1-based termasuk header
  username: string;
  passwordHash: string;
  role: "admin" | "user";
  name: string;
  email: string;
  photoURL?: string;
};

export async function getAllUsers(): Promise<SheetUser[]> {
  const sheets = getSheetsClient();
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SHEET_ID(),
    range: "Users!A2:F",
  });
  const rows = res.data.values || [];
  return rows.map((r, i) => ({
    row: i + 2,
    username: r[0] || "",
    passwordHash: r[1] || "",
    role: (r[2] as "admin" | "user") || "user",
    name: r[3] || "",
    email: r[4] || "",
    photoURL: r[5] || "",
  }));
}

export async function findUserByUsername(username: string) {
  const users = await getAllUsers();
  return users.find(
    (u) => u.username.toLowerCase() === username.toLowerCase()
  );
}

/** Update nama, email, dan/atau foto profil milik seorang user (dicari lewat username). */
export async function updateUserProfile(
  username: string,
  updates: { name?: string; email?: string; photoURL?: string }
) {
  const user = await findUserByUsername(username);
  if (!user) throw new Error("User tidak ditemukan");

  const merged = {
    username: user.username,
    passwordHash: user.passwordHash,
    role: user.role,
    name: updates.name ?? user.name,
    email: updates.email ?? user.email,
    photoURL: updates.photoURL ?? user.photoURL ?? "",
  };

  await updateUserRow(user.row, [
    merged.username,
    merged.passwordHash,
    merged.role,
    merged.name,
    merged.email,
    merged.photoURL,
  ]);

  return merged;
}

export async function appendUser(user: {
  username: string;
  passwordHash: string;
  role: "admin" | "user";
  name: string;
  email: string;
}) {
  const sheets = getSheetsClient();
  await sheets.spreadsheets.values.append({
    spreadsheetId: SHEET_ID(),
    range: "Users!A2:F",
    valueInputOption: "USER_ENTERED",
    requestBody: {
      values: [
        [user.username, user.passwordHash, user.role, user.name, user.email, ""],
      ],
    },
  });
}

export async function updateUserRow(row: number, values: string[]) {
  const sheets = getSheetsClient();
  await sheets.spreadsheets.values.update({
    spreadsheetId: SHEET_ID(),
    range: `Users!A${row}:F${row}`,
    valueInputOption: "USER_ENTERED",
    requestBody: { values: [values] },
  });
}

/* --------------------------- SETTINGS --------------------------- */

export type CalcSettings = {
  type: string;
  hargaPlatBesi: number;
  hargaProfilBaja: number;
  massaJenisPlat: number;
  upahMultiplier: number;
  assesorisMultiplier: number;
  luarJawaMultiplier: number;
  /** Skala 1-100% (tingkat kesulitan) — konstanta global admin per tipe. */
  skala: number;
  /** Berapa kali dari harga material besi — konstanta global admin per tipe. */
  kaliMaterial: number;
  /** Safety Factor — konstanta global admin per tipe (dulu diisi user per kalkulasi). */
  safetyFactor: number;
  /** Faktor Kali Pengaku — konstanta global admin per tipe. */
  faktorKaliPengaku: number;
  /** Bunga Diskonto (%) — konstanta global admin per tipe. */
  bungaDiskonto: number;
  /** Lama Diskonto (Hari) — konstanta global admin per tipe. */
  lamaDiskonto: number;
} & LainnyaSettings; // pengaturan per-range khusus menu "Lainnya" (optional)

const DEFAULT_SETTINGS: Omit<CalcSettings, "type"> = {
  hargaPlatBesi: 15000,
  hargaProfilBaja: 16000,
  massaJenisPlat: 7850,
  upahMultiplier: 0.7,
  assesorisMultiplier: 0.4,
  luarJawaMultiplier: 1.2,
  skala: 0, // admin wajib mengisi lewat panel pengaturan sebelum dipakai
  kaliMaterial: 0, // admin wajib mengisi lewat panel pengaturan sebelum dipakai
  safetyFactor: 1.2,
  faktorKaliPengaku: 0, // admin wajib mengisi lewat panel pengaturan sebelum dipakai
  bungaDiskonto: 0,
  lamaDiskonto: 0,
};

/**
 * Konversi nilai sel Google Sheets ke number.
 *
 * - Sel kosong -> fallback.
 * - Sudah bertipe number (mis. dari valueRenderOption UNFORMATTED_VALUE) -> dipakai apa adanya.
 * - String berlocale Indonesia ("0,3" atau "17.000,5") -> koma dianggap desimal,
 *   titik dianggap pemisah ribuan.
 * - Tidak bisa diparse -> fallback.
 */
function cellToNumber(val: unknown, fallback: number): number {
  if (val === undefined || val === null) return fallback;
  if (typeof val === "number") return Number.isFinite(val) ? val : fallback;
  const raw = String(val).trim();
  if (raw === "") return fallback;
  let normalized = raw;
  if (raw.includes(",")) normalized = raw.replace(/\./g, "").replace(",", ".");
  const n = Number(normalized);
  return Number.isFinite(n) ? n : fallback;
}

/** Kolom N (index 13) dst = pengaturan per-range khusus "Lainnya". */
const LAINNYA_FIRST_COL_INDEX = 13;

export async function getSettings(type: string): Promise<CalcSettings> {
  const sheets = getSheetsClient();
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SHEET_ID(),
    range: "Settings!A2:AQ",
    // Minta angka mentah (0.3), bukan string berformat locale spreadsheet ("0,3").
    valueRenderOption: "UNFORMATTED_VALUE",
  });
  const rows = res.data.values || [];
  const found = rows.find((r) => String(r[0] ?? "").trim() === type);

  // Pengaturan per-range hanya dibaca untuk menu "Lainnya"
  const buildLainnya = (row?: unknown[]): LainnyaSettings => {
    if (type !== "lainnya") return {};
    const out: LainnyaSettings = {};
    LAINNYA_KEYS.forEach((key, i) => {
      const param = LAINNYA_PARAMS[i % LAINNYA_PARAMS.length];
      out[key] = row
        ? cellToNumber(row[LAINNYA_FIRST_COL_INDEX + i], LAINNYA_DEFAULTS[param])
        : LAINNYA_DEFAULT_VALUES[key];
    });
    return out;
  };

  if (!found) {
    return { type, ...DEFAULT_SETTINGS, ...buildLainnya() };
  }
  return {
    type,
    hargaPlatBesi: cellToNumber(found[1], DEFAULT_SETTINGS.hargaPlatBesi),
    hargaProfilBaja: cellToNumber(found[2], DEFAULT_SETTINGS.hargaProfilBaja),
    massaJenisPlat: cellToNumber(found[3], DEFAULT_SETTINGS.massaJenisPlat),
    upahMultiplier: cellToNumber(found[4], DEFAULT_SETTINGS.upahMultiplier),
    assesorisMultiplier: cellToNumber(found[5], DEFAULT_SETTINGS.assesorisMultiplier),
    luarJawaMultiplier: cellToNumber(found[6], DEFAULT_SETTINGS.luarJawaMultiplier),
    skala: cellToNumber(found[7], DEFAULT_SETTINGS.skala),
    kaliMaterial: cellToNumber(found[8], DEFAULT_SETTINGS.kaliMaterial),
    safetyFactor: cellToNumber(found[9], DEFAULT_SETTINGS.safetyFactor),
    faktorKaliPengaku: cellToNumber(found[10], DEFAULT_SETTINGS.faktorKaliPengaku),
    bungaDiskonto: cellToNumber(found[11], DEFAULT_SETTINGS.bungaDiskonto),
    lamaDiskonto: cellToNumber(found[12], DEFAULT_SETTINGS.lamaDiskonto),
    ...buildLainnya(found),
  };
}

export async function upsertSettings(settings: CalcSettings) {
  const sheets = getSheetsClient();
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SHEET_ID(),
    range: "Settings!A2:A",
  });
  const rows = res.data.values || [];
  const idx = rows.findIndex((r) => String(r[0] ?? "").trim() === settings.type);

  const isLainnya = settings.type === "lainnya";

  const values: (string | number)[] = [
    settings.type,
    settings.hargaPlatBesi,
    settings.hargaProfilBaja,
    settings.massaJenisPlat,
    settings.upahMultiplier,
    settings.assesorisMultiplier,
    settings.luarJawaMultiplier,
    settings.skala,
    settings.kaliMaterial,
    settings.safetyFactor,
    settings.faktorKaliPengaku,
    settings.bungaDiskonto,
    settings.lamaDiskonto,
  ];

  if (isLainnya) {
    for (const key of LAINNYA_KEYS) {
      const v = settings[key];
      values.push(typeof v === "number" && Number.isFinite(v) ? v : LAINNYA_DEFAULT_VALUES[key]);
    }
  }

  const lastCol = isLainnya ? "AQ" : "M";

  if (idx === -1) {
    await sheets.spreadsheets.values.append({
      spreadsheetId: SHEET_ID(),
      range: `Settings!A2:${lastCol}`,
      valueInputOption: "USER_ENTERED",
      requestBody: { values: [values] },
    });
  } else {
    const row = idx + 2;
    await sheets.spreadsheets.values.update({
      spreadsheetId: SHEET_ID(),
      range: `Settings!A${row}:${lastCol}${row}`,
      valueInputOption: "USER_ENTERED",
      requestBody: { values: [values] },
    });
  }
}

/* ------------------------- MENU CUSTOM ------------------------- */
// Sheet "Menus" (dibuat otomatis): A=id | B=definisi menu (JSON)

async function menuRows(): Promise<string[][]> {
  const sheets = getSheetsClient();
  const meta = await sheets.spreadsheets.get({ spreadsheetId: SHEET_ID(), fields: "sheets.properties.title" });
  if (!meta.data.sheets?.some((s) => s.properties?.title === "Menus")) {
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId: SHEET_ID(),
      requestBody: { requests: [{ addSheet: { properties: { title: "Menus" } } }] },
    });
    await writeMenuRow(1, ["id", "data"]);
  }
  const res = await sheets.spreadsheets.values.get({ spreadsheetId: SHEET_ID(), range: "Menus!A2:B" });
  return (res.data.values || []) as string[][];
}

async function writeMenuRow(row: number, values: string[]) {
  await getSheetsClient().spreadsheets.values.update({
    spreadsheetId: SHEET_ID(),
    range: `Menus!A${row}:B${row}`,
    valueInputOption: "RAW", // rumus disimpan sebagai teks apa adanya
    requestBody: { values: [values] },
  });
}

export async function getMenus(): Promise<CustomMenu[]> {
  return (await menuRows()).flatMap((r) => {
    try {
      return r[0] ? [JSON.parse(r[1]) as CustomMenu] : [];
    } catch {
      return [];
    }
  });
}

export async function saveMenu(menu: CustomMenu) {
  const rows = await menuRows();
  const idx = rows.findIndex((r) => r[0] === menu.id);
  await writeMenuRow((idx === -1 ? rows.length : idx) + 2, [menu.id, JSON.stringify(menu)]);
}

export async function deleteMenu(id: string) {
  const idx = (await menuRows()).findIndex((r) => r[0] === id);
  if (idx !== -1) await writeMenuRow(idx + 2, ["", ""]);
}