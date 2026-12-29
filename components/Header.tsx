"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useRef, useEffect } from "react";
import { ChevronDown, LogOut, Settings, ArrowLeft } from "lucide-react";
import { useAuth } from "@/lib/auth-context";

export default function Header({
  title,
  showBack,
  backHref = "/menu",
}: {
  title: string;
  showBack?: boolean;
  backHref?: string;
}) {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };

  return (
    <header className="sticky top-0 z-30 navy-gradient shadow-lg">
      <div className="grid-overlay absolute inset-0 opacity-20" />
      <div className="relative mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-1.5 sm:gap-3 sm:px-6 sm:py-2.5">
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          {showBack ? (
            <Link
              href={backHref}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white transition hover:bg-white/10 sm:h-10 sm:w-10"
              aria-label="Kembali"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
          ) : (
            /*
              =========================================================
              LOGO RESPONSIVE
              - Mobile (default) : h-7 (28px) — hemat ruang, judul tetap muat
              - Tablet  (sm:)    : h-9 (36px)
              - Desktop (md:)    : h-12 (48px)
              Lebar otomatis mengikuti rasio (w-auto, object-contain).
              Ganti src="/logo.png" sesuai nama file di folder /public.
              =========================================================
            */
            <div className="flex h-7 w-auto items-center justify-center sm:h-9 md:h-12">
              <img
                src="/logo.png"
                alt="Logo"
                className="h-full w-auto object-contain"
              />
            </div>
          )}
        </div>

        <h1 className="min-w-0 flex-1 truncate text-center text-[11px] font-bold leading-tight tracking-wide text-white sm:text-base md:text-lg">
          {title}
        </h1>

        <div className="relative shrink-0" ref={menuRef}>
          <button
            onClick={() => setOpen((o) => !o)}
            className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-white transition hover:bg-white/10 sm:gap-2 sm:px-3 sm:py-1.5"
          >
            <div className="flex h-6 w-6 items-center justify-center overflow-hidden rounded-full bg-accent-gradient text-[11px] font-bold text-white">
              {user?.photoURL ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={user.photoURL} alt="Foto profil" className="h-full w-full object-cover" />
              ) : (
                user?.name?.[0]?.toUpperCase() || "?"
              )}
            </div>
            <span className="hidden max-w-[100px] truncate text-xs font-medium sm:inline">
              {user?.name}
            </span>
            <ChevronDown className="h-3.5 w-3.5 opacity-70" />
          </button>

          {open && (
            <div className="absolute right-0 top-11 w-52 overflow-hidden rounded-xl border border-navy/10 bg-white py-1 shadow-xl sm:top-12">
              <div className="border-b border-navy/10 px-4 py-2.5">
                <p className="truncate text-xs font-semibold text-navy">{user?.name}</p>
                <p className="truncate text-[11px] text-navy/50">
                  {user?.role === "admin" ? "Administrator" : "User"}
                </p>
              </div>
              <Link
                href="/profile"
                className="flex items-center gap-2 px-4 py-2.5 text-xs text-navy transition hover:bg-navy/5"
                onClick={() => setOpen(false)}
              >
                <Settings className="h-3.5 w-3.5" /> Pengaturan Profil
              </Link>
              <button
                onClick={handleLogout}
                className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-xs text-red-600 transition hover:bg-red-50"
              >
                <LogOut className="h-3.5 w-3.5" /> Keluar
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}