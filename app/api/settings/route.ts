import { NextRequest, NextResponse } from "next/server";
import { getSettings, upsertSettings, CalcSettings } from "@/lib/sheets";
import { verifySession, SESSION_COOKIE } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const type = req.nextUrl.searchParams.get("type");
  if (!type) return NextResponse.json({ error: "Parameter 'type' wajib diisi" }, { status: 400 });
  try {
    const settings = await getSettings(type);
    return NextResponse.json({ settings });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  const session = token ? verifySession(token) : null;
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Hanya admin yang dapat mengubah pengaturan" }, { status: 403 });
  }

  try {
    const body = (await req.json()) as CalcSettings;
    if (!body.type) return NextResponse.json({ error: "Parameter 'type' wajib diisi" }, { status: 400 });
    await upsertSettings(body);
    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
