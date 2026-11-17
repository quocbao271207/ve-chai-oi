/** Đọc file ảnh, xoay đúng chiều và thu nhỏ về cạnh dài tối đa `max` px (JPEG). */
export async function fileToResizedDataUrl(file: File | Blob, max = 1280, quality = 0.85): Promise<string> {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * scale),
    h = Math.round(bmp.height * scale);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  c.getContext("2d")!.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  return c.toDataURL("image/jpeg", quality);
}

/** Thu nhỏ một data URL bất kỳ (kể cả SVG) thành JPEG. */
export function resizeDataUrl(src: string, max = 480, quality = 0.75): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.naturalWidth || max, img.naturalHeight || max));
      const w = Math.round((img.naturalWidth || max) * scale),
        h = Math.round((img.naturalHeight || max * 0.75) * scale);
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      resolve(c.toDataURL("image/jpeg", quality));
    };
    img.onerror = reject;
    img.src = src;
  });
}
