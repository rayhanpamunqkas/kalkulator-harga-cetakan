"use client";

/**
 * Diagram referensi U Ditch.
 * - Gambar teknik (2 panel: penampang atas + tampak samping bawah)
 *   adalah file PNG statis di /public (lihat prop `src`).
 * - Label dimensi (t1, H, W, L, t2) digambar sebagai SVG overlay
 *   transparan di atas gambar.
 *
 * KALIBRASI:
 * - `aspect-[400/400]` dan `viewBox="0 0 400 400"` HARUS SAMA.
 * - Untuk geser label: ubah angka x/y di objek LABELS.
 *     x lebih besar → geser ke KANAN
 *     y lebih besar → geser ke BAWAH
 * - Range nilai: 0–400.
 * - Label dengan y > 400 akan terpotong (di luar area gambar).
 */

type DiagramLabel = "H1" | "H2" | "W" | "L" ;

const KEY_TO_LABEL: Record<string, DiagramLabel> = {
  tinggiKaki: "H1",       // Tinggi Dinding (H1)  → height of U
  tinggiKakiBed: "H2",       // Tinggi Kaki Bed (H2) → height of bed
  lebar: "W",            // Lebar Dinding (W)   → top edge of side view
  panjangSpan: "L",      // Panjang Span (L)    → bottom edge of side view
  // tebalPlatBed: "t2",    // Tebal Plat Bed (t)  → base plate thickness
};

/**
 * Titik tengah lingkaran label, dalam koordinat viewBox 0 0 400 400.
 * Semua y dipastikan ≤ 385 supaya tidak terpotong di tepi bawah.
 */
const LABELS: Record<DiagramLabel, { x: number; y: number }> = {
  H1: { x: 433, y: 195 },   
  H2: { x: 433, y: 293 },   
  W:  { x: 45, y: 377 },   // sisi atas tampak samping (lebar)
  L:  { x: 340, y: 363  },   // sisi bawah tampak samping (panjang) — naik dari 425
  // t2: { x: 390, y: 384 },   // kanan-bawah tampak samping (tebal plat bed) — naik dari 400
};

export default function UDitchDiagram({
  highlight,
  src = "/diagrams/u-ditch.png",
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
        {/* Gambar teknik - ganti file di /public/diagrams/u-ditch.png */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt="Diagram U Ditch"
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

      {/* <p className="text-center text-[11px] leading-relaxed text-navy/40">
        Klik salah satu field di Parameter Dinding/Bed untuk melihat posisinya di sini.
      </p> */}
    </div>
  );
}