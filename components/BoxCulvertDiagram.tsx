"use client";

/**
 * Diagram referensi Box Culvert.
 * - Gambar teknik penampang box culvert (PNG statis) di /public.
 * - Label dimensi (t, H, W, L) digambar sebagai SVG overlay transparan.
 *
 * KALIBRASI:
 * - `aspect-[400/400]` dan `viewBox="0 0 400 400"` HARUS SAMA.
 * - Geser label: ubah angka x/y di objek LABELS.
 *     x lebih besar → geser ke KANAN
 *     y lebih besar → geser ke BAWAH
 * - Range nilai: 0–400. Label dengan y > 385 atau y < 15 akan terpotong.
 */

type DiagramLabel = "t" | "H1" | "H2" | "W" | "L";

const KEY_TO_LABEL: Record<string, DiagramLabel> = {
  tebal:          "t",  // Tebal (t)            → tebal (inner)
  tinggiKaki:    "H1",  // Tinggi Dinding (H1)   → vertical dimension
  tinggiKakiBed: "H2",  // Tinggi Kaki Bed (H2) → vertical dimension
  lebar:          "W",  // Lebar Dinding (W)    → horizontal dimension
  panjangSpan:    "L",  // Panjang Span (L)     → bottom edge of side view
};

/**
 * Titik tengah lingkaran label, dalam koordinat viewBox 0 0 400 400.
 */
const LABELS: Record<DiagramLabel, { x: number; y: number }> = {
  t:  { x: 210, y: 71 },  // kiri, di luar box (tebal)
  H1: { x: 362, y: 245 },  // kanan, di sisi dimensi vertikal (tinggi)
  H2: { x: 362, y: 319 },  // atas, di sisi dimensi vertikal (tinggi)
  W:  { x: 102, y: 375 },  // bawah, di sisi dimensi horizontal (lebar)
  L:  { x: 274, y: 389 },  // sisi bawah tampak samping (panjang span)
};

export default function BoxCulvertDiagram({
  highlight,
  src = "/diagrams/box-culvert.png",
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
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt="Diagram Box Culvert"
          className="absolute inset-0 h-full w-full select-none object-contain"
          draggable={false}
        />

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