import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";

// Catatan: sengaja TIDAK memakai next/font/google (Inter) agar build tidak
// bergantung pada koneksi ke fonts.googleapis.com. Font "Inter" dipakai lewat
// system font stack di globals.css. Jika ingin font Inter asli, bisa
// tambahkan <link> Google Fonts di sini atau aktifkan kembali next/font.

export const metadata: Metadata = {
  title: "Kalkulator Harga Cetakan",
  description: "Kalkulator harga cetakan U Ditch, Box Culvert, Full/Half Slab, Sepatu Pancang, Marine-Hexagon, dan lainnya.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className="font-sans antialiased">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
