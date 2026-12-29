"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, User, Loader2, Gauge } from "lucide-react";
import { useAuth } from "@/lib/auth-context";

export default function LoginPage() {
  const { user, loading, login } = useAuth();
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user) router.replace("/menu");
  }, [loading, user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    const res = await login(username, password);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || "Login gagal");
      return;
    }
    router.push("/menu");
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      {/*
        =====================================================================
        BACKGROUND FOTO AUTENTIKASI
        Ganti "backgroundImage" di bawah dengan foto Anda. Dua cara:
        1) Taruh file foto di /public, misal /public/auth-bg.jpg, lalu ganti
           url menjadi url('/auth-bg.jpg')
        2) Atau gunakan URL foto online (https://...)
        =====================================================================
      */}
      <div
        className="absolute inset-0 -z-20 bg-cover bg-center"
        style={{
          backgroundImage: "url('/auth-bg.png')", // <-- GANTI DI SINI
        }}
      />
      <div className="absolute inset-0 -z-10 navy-gradient opacity-95" />
      <div className="absolute inset-0 -z-10 grid-overlay opacity-40" />
      <div className="pointer-events-none absolute -left-24 top-1/3 -z-10 h-72 w-72 rounded-full bg-accent-yellow/20 blur-[100px]" />
      <div className="pointer-events-none absolute -right-24 bottom-1/4 -z-10 h-72 w-72 rounded-full bg-navy-light/40 blur-[100px]" />

      <div className="glass-panel w-full max-w-md p-8 sm:p-10">
        <div className="mb-8 flex flex-col items-center text-center">
          <img src="/logo.png" alt="Logo" className="mb-4 h-12 w-auto object-contain" />
          <h1 className="text-xl font-bold text-white">Kalkulator Harga Cetakan</h1>
          <p className="accent-underline mt-2 text-sm text-white/60">Masuk untuk melanjutkan</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-white/70">Username</label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                className="w-full rounded-lg border border-white/15 bg-white/10 py-2.5 pl-10 pr-3 text-sm text-white placeholder-white/40 outline-none transition focus:border-accent-yellow focus:ring-2 focus:ring-accent-yellow/40"
                placeholder="username anda"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-white/70">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full rounded-lg border border-white/15 bg-white/10 py-2.5 pl-10 pr-3 text-sm text-white placeholder-white/40 outline-none transition focus:border-accent-yellow focus:ring-2 focus:ring-accent-yellow/40"
                placeholder="••••••••"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-xs text-red-200">
              {error}
            </p>
          )}

          <button type="submit" disabled={submitting} className="btn-accent w-full">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Masuk
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-white/50">
          Belum punya akun?{" "}
          <Link href="/register" className="font-semibold text-accent-yellow hover:underline">
            Daftar di sini
          </Link>
        </p>

        {/* <p className="mt-4 text-center text-[11px] text-white/30">
          Akses admin & user dibedakan otomatis berdasarkan role akun di database.
        </p> */}
      </div>
    </main>
  );
}
