"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { useRouter } from "next/navigation";

export type ClientUser = {
  username: string;
  role: "admin" | "user";
  name: string;
  email: string;
  photoURL?: string;
};

type AuthContextType = {
  user: ClientUser | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  updateProfile: (data: {
    name: string;
    email: string;
    photoURL?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<ClientUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = async () => {
    try {
      const res = await fetch("/api/auth/me");
      const data = await res.json();
      setUser(data.user);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  /**
   * ============================================================
   *  AUTO-LOGOUT SAAT TAB DITUTUP (dengan skip-saat-refresh)
   * ============================================================
   * - pagehide : event paling reliable untuk tab ditutup (mobile & desktop)
   * - sendBeacon : request tetap terkirim walau tab sudah tutup
   * - Skip saat reload (F5) : pakai performance.navigation.type
   * ============================================================
   */
  useEffect(() => {
    if (!user) return;

    const doLogoutBeacon = () => {
      // Skip kalau user sedang refresh halaman (F5 / Ctrl+R)
      try {
        const navEntries = performance.getEntriesByType("navigation");
        const navEntry = navEntries[0] as PerformanceNavigationTiming | undefined;
        if (navEntry?.type === "reload") {
          return; // jangan logout, biarkan halaman reload normal
        }
      } catch {
        // kalau API tidak didukung, lanjut saja (tidak skip)
      }

      try {
        const blob = new Blob([JSON.stringify({})], {
          type: "application/json",
        });
        navigator.sendBeacon("/api/auth/logout", blob);
      } catch {
        // abaikan
      }
    };

    window.addEventListener("pagehide", doLogoutBeacon);

    return () => {
      window.removeEventListener("pagehide", doLogoutBeacon);
    };
  }, [user?.username]);

  const login = async (username: string, password: string) => {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json();
    if (!res.ok) return { ok: false, error: data.error || "Login gagal" };
    setUser(data.user);
    return { ok: true };
  };

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
  };

  const updateProfile = async (data: {
    name: string;
    email: string;
    photoURL?: string;
  }) => {
    const res = await fetch("/api/auth/update-profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const resData = await res.json();
    if (!res.ok) return { ok: false, error: resData.error || "Gagal menyimpan perubahan" };
    setUser(resData.user);
    return { ok: true };
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, login, logout, refresh, updateProfile }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth harus dipakai di dalam <AuthProvider>");
  return ctx;
}

/** Hook kecil untuk melindungi halaman: redirect ke "/" jika belum login. */
export function useRequireAuth() {
  const { user, loading } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (!loading && !user) router.replace("/");
  }, [loading, user, router]);
  return { user, loading };
}