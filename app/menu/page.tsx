"use client";

import { useEffect, useState } from "react";
import type { CustomMenu } from "@/lib/customMenu";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { useRequireAuth } from "@/lib/auth-context";
import Header from "@/components/Header";
import { MENU_ITEMS } from "@/lib/calculatorConfigs";

/**
 * Segitiga peringatan (warning triangle) — dipakai sebagai background
 * teks "Under Develop".
 */
function WarningTriangle({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
}

export default function MenuPage() {
  const { user, loading } = useRequireAuth();
  const [failed, setFailed] = useState<Record<string, boolean>>({});

  const [custom, setCustom] = useState<CustomMenu[]>([]);

  useEffect(() => {
    fetch("/api/menus")
      .then((r) => r.json())
      .then((d) => setCustom(d.menus ?? []))
      .catch(() => {});
  }, []);
  
  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f4f6fb]">
        <Loader2 className="h-6 w-6 animate-spin text-navy" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f6fb]">
      <Header title="Kalkulator Harga Cetakan" />

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-accent-yellow">
            {user.role === "admin" ? "Mode Administrator" : "Pilih Jenis Cetakan"}
          </p>
          <h2 className="accent-underline mt-1 text-2xl font-bold text-navy sm:text-3xl">
            Halo, {user.name.split(" ")[0]}
          </h2>
          <p className="mt-3 max-w-xl text-sm text-navy/60">
            Pilih jenis produk di bawah untuk mulai menghitung estimasi harga set cetakan.
          </p>
          {user.role === "admin" && (
            <Link href="/admin/menu" className="btn-primary mt-4 inline-flex">
              + Kelola menu cetakan
            </Link>
          )}
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-6 sm:gap-y-12">
          {[...MENU_ITEMS, ...custom.map((m) => ({ type: m.id, label: m.label, image: m.image }))].map((item, i) => {
            const showImage = !!item.image && !failed[item.type];
            return (
              <Link
                key={item.type}
                href={`/calculator/${item.type}`}
                className="group relative block transition hover:-translate-y-1"
                style={{ animationDelay: `${i * 60}ms` }}
              >
                <div className="aspect-[16/9] w-full overflow-hidden rounded-2xl bg-gradient-to-br from-slate-100 to-slate-300 shadow-[0_8px_24px_rgba(10,21,84,0.10)] transition group-hover:shadow-[0_12px_32px_rgba(10,21,84,0.18)] sm:rounded-3xl">
                  {showImage ? (
                    <img
                      src={item.image}
                      alt={item.label}
                      className="h-full w-full object-cover"
                      onError={() =>
                        setFailed((prev) => ({ ...prev, [item.type]: true }))
                      }
                    />
                  ) : (
                    /* Fallback: teks "Under Develop" dengan segitiga di belakangnya */
                    <div className="relative flex h-full w-full items-center justify-center">
                      <WarningTriangle className="pointer-events-none absolute h-20 w-20 text-navy/10 transition-transform duration-500 ease-out group-hover:scale-125 sm:h-24 sm:w-24" />
                      <span className="relative text-xs font-bold text-navy/70 sm:text-sm">
                        {item.type.startsWith("c-") ? item.label : "Under Develop"}
                      </span>
                    </div>
                  )}
                </div>

                <div className="relative z-10 mx-auto -mt-6 w-[92%] rounded-full bg-white px-3 py-2.5 text-center shadow-[0_6px_16px_rgba(10,21,84,0.12)] ring-1 ring-navy/5 transition group-hover:ring-accent-yellow sm:-mt-7 sm:px-4 sm:py-3">
                  <span className="text-xs font-bold text-navy sm:text-sm">{item.label}</span>
                </div>
              </Link>
            );
          })}
        </div>
      </main>
    </div>
  );
}