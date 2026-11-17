/**
 * Average-hash 8×8 (64 bit, dạng hex) của ảnh — phát hiện ảnh bị dùng lại để "chụp ảo" lấy điểm.
 * Hai ảnh có khoảng cách Hamming ≤ 6 coi như cùng một ảnh.
 */
export function averageHash(src: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = 8;
      c.height = 8;
      const ctx = c.getContext("2d")!;
      ctx.drawImage(img, 0, 0, 8, 8);
      const d = ctx.getImageData(0, 0, 8, 8).data;
      const g: number[] = [];
      for (let i = 0; i < 64; i++) g.push(0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]);
      const avg = g.reduce((a, b) => a + b, 0) / 64;
      let hex = "";
      for (let i = 0; i < 64; i += 4) {
        let nib = 0;
        for (let j = 0; j < 4; j++) nib = (nib << 1) | (g[i + j] >= avg ? 1 : 0);
        hex += nib.toString(16);
      }
      resolve(hex);
    };
    img.onerror = reject;
    img.src = src;
  });
}

export function hamming(a: string, b: string) {
  let d = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    let x = parseInt(a[i], 16) ^ parseInt(b[i], 16);
    while (x) {
      d += x & 1;
      x >>= 1;
    }
  }
  return d;
}

export const isNearDuplicate = (h: string, list: { h: string }[], threshold = 6) => list.some((x) => hamming(h, x.h) <= threshold);
