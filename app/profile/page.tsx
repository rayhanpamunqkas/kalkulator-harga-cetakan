"use client";

import { useState } from "react";
import { Loader2, User, Mail, Shield, Camera, Check, AlertCircle } from "lucide-react";
import { useRequireAuth, useAuth } from "@/lib/auth-context";
import Header from "@/components/Header";
import { compressImageToDataUrl } from "@/lib/image";

export default function ProfilePage() {
  const { user, loading } = useRequireAuth();
  const { updateProfile } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [initialized, setInitialized] = useState(false);

  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ type: "ok" | "error"; msg: string } | null>(null);
  const [photoError, setPhotoError] = useState("");
  const [compressing, setCompressing] = useState(false);

  // isi form sekali saat data user tersedia
  if (user && !initialized) {
    setName(user.name || "");
    setEmail(user.email || "");
    setInitialized(true);
  }

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f4f6fb]">
        <Loader2 className="h-6 w-6 animate-spin text-navy" />
      </div>
    );
  }

  const handlePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError("");
    setCompressing(true);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setPhotoDataUrl(dataUrl);
    } catch (err: any) {
      setPhotoError(err.message || "Gagal memproses foto");
    } finally {
      setCompressing(false);
      e.target.value = ""; // izinkan pilih file yang sama lagi kalau perlu
    }
    // Catatan: foto disimpan sebagai data-URI (JPEG terkompresi) langsung ke
    // kolom "photoURL" di Google Sheet. Untuk penggunaan skala besar, ganti
    // dengan unggah ke storage terpisah (mis. Google Drive / Cloudinary)
    // lalu simpan URL-nya saja.
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);
    setSaving(true);
    const res = await updateProfile({
      name,
      email,
      photoURL: photoDataUrl ?? user.photoURL ?? "",
    });
    setSaving(false);
    setStatus(
      res.ok
        ? { type: "ok", msg: "Perubahan tersimpan." }
        : { type: "error", msg: res.error || "Gagal menyimpan perubahan." }
    );
  };

  const displayedPhoto = photoDataUrl || user.photoURL;

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div
        className="absolute inset-0 -z-20 bg-cover bg-center"
        style={{ backgroundImage: "url('/auth-bg.jpg')" }}
      />
      <div className="absolute inset-0 -z-10 navy-gradient opacity-95" />
      <div className="absolute inset-0 -z-10 grid-overlay opacity-40" />

      <Header title="Pengaturan Profil" showBack />

      <main className="relative mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <div className="card p-6 sm:p-8">
          <div className="mb-8 flex flex-col items-center gap-4 border-b border-navy/10 pb-8">
            <div className="relative">
              <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-navy text-3xl font-bold text-white">
                {displayedPhoto ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={displayedPhoto} alt="Foto profil" className="h-full w-full object-cover" />
                ) : (
                  user.name?.[0]?.toUpperCase()
                )}
              </div>
              <label className="absolute -bottom-1 -right-1 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-accent-yellow text-navy-dark shadow-glow transition hover:brightness-105">
                {compressing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
                <input type="file" accept="image/*" className="hidden" onChange={handlePhoto} />
              </label>
            </div>
            <div className="text-center">
              <p className="text-lg font-bold text-navy">{user.name}</p>
              <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-navy/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-navy/60">
                <Shield className="h-3 w-3" />
                {user.role === "admin" ? "Administrator" : "User"}
              </span>
            </div>
            {photoError && (
              <p className="flex items-center gap-1.5 text-xs text-red-500">
                <AlertCircle className="h-3.5 w-3.5" /> {photoError}
              </p>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-navy/60">Nama Lengkap</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy/30" />
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="input-field pl-10"
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-navy/60">Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy/30" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-field pl-10"
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-navy/60">Username</label>
              <input defaultValue={user.username} disabled className="input-field" />
            </div>

            <div className="pt-2">
              <button type="submit" disabled={saving} className="btn-primary w-full sm:w-auto">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Simpan Perubahan
              </button>

              {status && (
                <p
                  className={`mt-3 flex items-center gap-1.5 text-xs ${
                    status.type === "ok" ? "text-emerald-600" : "text-red-500"
                  }`}
                >
                  {status.type === "ok" ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <AlertCircle className="h-3.5 w-3.5" />
                  )}
                  {status.msg}
                </p>
              )}
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}