import { NextRequest, NextResponse } from "next/server";
import { updateUserProfile } from "@/lib/sheets";
import { verifySession, signSession, SESSION_COOKIE } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  const session = token ? verifySession(token) : null;
  if (!session) {
    return NextResponse.json({ error: "Sesi tidak valid, silakan login ulang" }, { status: 401 });
  }

  try {
    const { name, email, photoURL } = await req.json();
    if (!name || !name.trim()) {
      return NextResponse.json({ error: "Nama tidak boleh kosong" }, { status: 400 });
    }

    const updated = await updateUserProfile(session.username, {
      name: name.trim(),
      email: (email || "").trim(),
      photoURL: photoURL || "",
    });

    const newToken = signSession({
      username: updated.username,
      role: updated.role,
      name: updated.name,
      email: updated.email,
      photoURL: updated.photoURL,
    });

    const res = NextResponse.json({
      user: {
        username: updated.username,
        role: updated.role,
        name: updated.name,
        email: updated.email,
        photoURL: updated.photoURL,
      },
    });
    res.cookies.set(SESSION_COOKIE, newToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Gagal menyimpan perubahan" }, { status: 500 });
  }
}