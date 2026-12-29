import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { appendUser, findUserByUsername } from "@/lib/sheets";

export async function POST(req: NextRequest) {
  try {
    const { username, password, name, email } = await req.json();
    if (!username || !password || !name) {
      return NextResponse.json({ error: "Lengkapi semua field" }, { status: 400 });
    }

    const existing = await findUserByUsername(username);
    if (existing) {
      return NextResponse.json({ error: "Username sudah digunakan" }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    // Akun baru selalu didaftarkan sebagai "user".
    // Untuk membuat akun admin, ubah kolom "role" langsung di Google Sheet.
    await appendUser({ username, passwordHash, role: "user", name, email: email || "" });

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Terjadi kesalahan" }, { status: 500 });
  }
}
