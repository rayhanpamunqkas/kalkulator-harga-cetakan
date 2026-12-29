"use client";

export async function compressImageToDataUrl(
  file: File,
  {
    maxDimension = 256,
    maxBase64Length = 45000, // beri ruang di bawah batas 50.000 karakter sel Sheets
    startQuality = 0.8,
  }: { maxDimension?: number; maxBase64Length?: number; startQuality?: number } = {}
): Promise<string> {
  const imgUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Gagal membaca file gambar"));
      el.src = imgUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Browser tidak mendukung pemrosesan gambar");
    ctx.drawImage(img, 0, 0, w, h);

    let quality = startQuality;
    let dataUrl = canvas.toDataURL("image/jpeg", quality);

    while (dataUrl.length > maxBase64Length && quality > 0.2) {
      quality -= 0.1;
      dataUrl = canvas.toDataURL("image/jpeg", quality);
    }

    if (dataUrl.length > maxBase64Length) {
      throw new Error("Foto masih terlalu besar setelah dikompres. Coba pakai foto lain yang lebih sederhana.");
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(imgUrl);
  }
}