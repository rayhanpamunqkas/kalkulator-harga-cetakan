"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ username: "", password: "", name: "", email: "" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const update = (key: string, value: string) => setForm((f) => ({ ...f, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    setSubmitting(false);
    if (!res.ok) {
      setError(data.error || "Pendaftaran gagal");
      return;
    }
    setSuccess(true);
    setTimeout(() => router.push("/"), 1200);
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      <div
        className="absolute inset-0 -z-20 bg-cover bg-center"
        style={{ backgroundImage: "url('/auth-bg.jpg')" }}
      />
      <div className="absolute inset-0 -z-10 navy-gradient opacity-95" />
      <div className="absolute inset-0 -z-10 grid-overlay opacity-40" />

      <div className="glass-panel w-full max-w-md p-8 sm:p-10">
        <div className="mb-8 flex flex-col items-center text-center">
          <img src="/logo.png" alt="Logo" className="mb-4 h-12 w-auto object-contain" />
          <h1 className="text-xl font-bold text-white">Buat Akun Baru</h1>
          {/* <p className="accent-underline mt-2 text-sm text-white/60">Akun baru otomatis berperan sebagai user</p> */}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-white/70">Nama Lengkap</label>
            <input
              required
              value={form.name}
              onChange={(e) => update("name", e.target.value)}
              className="w-full rounded-lg border border-white/15 bg-white/10 px-3 py-2.5 text-sm text-white placeholder-white/40 outline-none focus:border-accent-yellow focus:ring-2 focus:ring-accent-yellow/40"
              placeholder="Nama Anda"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-white/70">Username</label>
            <input
              required
              value={form.username}
              onChange={(e) => update("username", e.target.value)}
              className="w-full rounded-lg border border-white/15 bg-white/10 px-3 py-2.5 text-sm text-white placeholder-white/40 outline-none focus:border-accent-yellow focus:ring-2 focus:ring-accent-yellow/40"
              placeholder="username"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-white/70">Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => update("email", e.target.value)}
              className="w-full rounded-lg border border-white/15 bg-white/10 px-3 py-2.5 text-sm text-white placeholder-white/40 outline-none focus:border-accent-yellow focus:ring-2 focus:ring-accent-yellow/40"
              placeholder="email@contoh.com"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-white/70">Password</label>
            <input
              type="password"
              required
              value={form.password}
              onChange={(e) => update("password", e.target.value)}
              className="w-full rounded-lg border border-white/15 bg-white/10 px-3 py-2.5 text-sm text-white placeholder-white/40 outline-none focus:border-accent-yellow focus:ring-2 focus:ring-accent-yellow/40"
              placeholder="••••••••"
            />
          </div>

          {error && (
            <p className="rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-xs text-red-200">{error}</p>
          )}
          {success && (
            <p className="rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
              Akun berhasil dibuat! Mengarahkan ke halaman login...
            </p>
          )}

          <button type="submit" disabled={submitting} className="btn-accent w-full">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Daftar
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-white/50">
          Sudah punya akun?{" "}
          <Link href="/" className="font-semibold text-accent-yellow hover:underline">
            Masuk di sini
          </Link>
        </p>
      </div>
    </main>
  );
}