// Photo de badge : recadrée en portrait 4:5 (visage un peu vers le haut) et
// réduite dans le navigateur, pour un envoi léger même en 4G.
export async function resizePhoto(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const W = 600, H = 750;
  const scale = Math.max(W / bmp.width, H / bmp.height);
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const dw = bmp.width * scale, dh = bmp.height * scale;
  c.getContext("2d")!.drawImage(bmp, (W - dw) / 2, Math.min(0, (H - dh) / 3), dw, dh);
  return c.toDataURL("image/jpeg", 0.85);
}
