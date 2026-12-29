"use client";

/**
 * Diagram referensi Square Piles.
 * - Gambar teknik penampang Square Piles (PNG statis) di /public/diagrams/square-piles.png.
 * - Label dimensi (t1, H, W, L) digambar sebagai SVG overlay transparan.
 *
 * KALIBRASI:
 * - `aspect-[400/400]` dan `viewBox="0 0 400 400"` HARUS SAMA.
 * - Geser label: ubah angka x/y di objek LABELS.
 *     x lebih besar → geser ke KANAN
 *     y lebih besar → geser ke BAWAH
 * - Range nilai: 0–400. Label dengan y > 385 atau y < 15 akan terpotong.
 */

type DiagramLabel = "H2" | "H1" | "W" | "L";

const KEY_TO_LABEL: Record<string, DiagramLabel> = {
  tinggiKakiBed: "H2",
  tinggiKaki: "H1",   // Tinggi Dinding (H1)      → dimensi vertikal
  lebar: "W",        // Lebar Dinding (W1)       → jarak antar dinding (tampak atas)
  panjangSpan: "L",  // Panjang Span Dinding (L) → panjang total (tampak elevasi)
};

/**
 * Titik tengah lingkaran label, dalam koordinat viewBox 0 0 400 400.
 * Nilai di bawah ini PERKIRAAN AWAL — sesuaikan dengan posisi asli di
 * gambar /public/diagrams/square-piles.png milik Anda.
 */
const LABELS: Record<DiagramLabel, { x: number; y: number }> = {
  H1: { x: 515, y: 145 },   // kanan, sisi dimensi vertikal (tinggi dinding)
  H2: { x: 515, y: 190 },   // kiri, di luar dinding (tebal plat)
  W:  { x: 458, y: 70 },   // atas, di antara dua dinding (lebar)
  L:  { x: 338, y: 300 },  // bawah, sepanjang tampak elevasi (panjang span)
};

export default function SquarePilesDiagram({
  highlight,
  src = "/diagrams/square-piles.png",
}: {
  highlight?: string | null;
  src?: string;
}) {
  const active: DiagramLabel | undefined = highlight
    ? KEY_TO_LABEL[highlight]
    : undefined;
  const isOn = (label: DiagramLabel) => active === label;

  return (
    <div className="flex w-full flex-col items-center justify-center gap-0">
      <div className="relative mx-auto h-full min-h-[200px] w-full max-w-[400px]">
        {/* Gambar teknik - ganti file di /public/diagrams/square-piles.png */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt="Diagram Square Piles"
          className="absolute inset-0 h-full w-full select-none object-contain"
          draggable={false}
        />

        {/* Overlay label - SVG transparan di atas gambar */}
        <svg
          viewBox="0 0 400 400"
          className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
          aria-hidden
        >
          {(Object.keys(LABELS) as DiagramLabel[]).map((label) => {
            const { x, y } = LABELS[label];
            const on = isOn(label);
            return (
              <g key={label} className={on ? "diagram-pulse" : ""}>
                <circle
                  cx={x}
                  cy={y}
                  r={13}
                  className={
                    on
                      ? "fill-accent-yellow stroke-navy"
                      : "fill-white/90 stroke-navy/40"
                  }
                  strokeWidth={1.5}
                />
                <text
                  x={x}
                  y={y + 4.5}
                  textAnchor="middle"
                  fontSize={12}
                  className={
                    on
                      ? "fill-navy font-bold"
                      : "fill-navy/60 font-semibold"
                  }
                >
                  {label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}