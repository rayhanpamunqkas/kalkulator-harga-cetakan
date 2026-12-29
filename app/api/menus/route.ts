import { NextRequest, NextResponse } from "next/server";
import { deleteMenu, getMenus, saveMenu } from "@/lib/sheets";
import { verifySession, SESSION_COOKIE } from "@/lib/auth";
import { validateMenu, type CustomMenu } from "@/lib/customMenu";

export const dynamic = "force-dynamic";

const session = (req: NextRequest) => {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  return token ? verifySession(token) : null;
};
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function GET(req: NextRequest) {
  if (!session(req)) return fail("Silakan login", 401);
  try {
    return NextResponse.json({ menus: await getMenus() });
  } catch (err: any) {
    return fail(err.message, 500);
  }
}

export async function POST(req: NextRequest) {
  if (session(req)?.role !== "admin") return fail("Hanya admin", 403);
  try {
    const menu = (await req.json()) as CustomMenu;
    const invalid = validateMenu(menu);
    if (invalid) return fail(invalid, 400);
    if (!menu.id) {
      const slug = menu.label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      menu.id = `c-${slug || Date.now()}`;
      if ((await getMenus()).some((m) => m.id === menu.id)) return fail("Nama cetakan sudah ada", 409);
    }
    await saveMenu(menu);
    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return fail(err.message, 500);
  }
}

export async function DELETE(req: NextRequest) {
  if (session(req)?.role !== "admin") return fail("Hanya admin", 403);
  try {
    await deleteMenu(req.nextUrl.searchParams.get("id") || "");
    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return fail(err.message, 500);
  }
}