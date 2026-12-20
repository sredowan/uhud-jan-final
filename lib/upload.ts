import { api } from './api';
import { today } from './gallery';

const MAX_SIDE = 2400;

const localDay = (ms: number) => {
  const d = new Date(ms);
  return new Date(ms - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

/** Reads the day a camera or phone wrote into a JPEG (the EXIF "date taken"). WhatsApp removes it, so it can be missing. */
export const cameraDay = async (file: File): Promise<string | null> => {
  try {
    const view = new DataView(await file.slice(0, 256 * 1024).arrayBuffer());
    if (view.getUint16(0) !== 0xffd8) return null;
    let at = 2;
    while (at + 4 < view.byteLength && view.getUint8(at) === 0xff) {
      const marker = view.getUint8(at + 1), size = view.getUint16(at + 2);
      if (marker === 0xe1 && view.getUint32(at + 4) === 0x45786966) {
        const base = at + 10;
        const little = view.getUint16(base) === 0x4949;
        const u16 = (o: number) => view.getUint16(base + o, little), u32 = (o: number) => view.getUint32(base + o, little);
        const find = (dir: number, tag: number) => {
          for (let i = 0, n = u16(dir); i < n; i++) if (u16(dir + 2 + i * 12) === tag) return dir + 2 + i * 12;
          return -1;
        };
        const first = u32(4), exif = find(first, 0x8769);
        let entry = exif < 0 ? -1 : find(u32(exif + 8), 0x9003);
        if (entry < 0) entry = find(first, 0x0132);
        if (entry < 0) return null;
        const start = base + u32(entry + 8);
        const text = Array.from({ length: 10 }, (_, i) => String.fromCharCode(view.getUint8(start + i))).join('');
        const day = text.replace(/^(\d{4}):(\d\d):(\d\d)$/, '$1-$2-$3');
        return /^(19|20)\d\d-\d\d-\d\d$/.test(day) && !Number.isNaN(Date.parse(day)) && day <= today() ? day : null;
      }
      if (marker === 0xda) return null;
      at += 2 + size;
    }
  } catch { /* A file we cannot read simply has no date. */ }
  return null;
};

export const photoDate = async (file: File) => {
  const saved = localDay(file.lastModified || Date.now());
  return (await cameraDay(file)) || (saved <= today() ? saved : today());
};

/**
 * Makes a photo small enough to load quickly. Redrawing it also drops the hidden GPS position phones add.
 * Logos and plans keep their see-through areas by staying PNG.
 */
const shrink = async (file: File, keepPng: boolean): Promise<File> => {
  if (/\.(gif|ico)$/i.test(file.name)) return file;
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error(/\.hei[cf]$/i.test(file.name)
      ? `${file.name} is an iPhone HEIC photo, which this browser cannot read. Upload it from the iPhone itself or from Safari.`
      : `${file.name} could not be opened as a picture. Use a JPG, PNG or WebP file.`);
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const png = keepPng && /png|webp|avif/.test(file.type);
  if (png && scale === 1) return file;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d')!;
  if (!png) { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height); }
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>(done => canvas.toBlob(done, png ? 'image/png' : 'image/jpeg', 0.86));
  if (!blob) throw new Error(`${file.name} could not be prepared. Try a smaller photo.`);
  return new File([blob], png ? 'picture.png' : 'photo.jpg', { type: blob.type });
};

/** Sends one picture to the server and returns its web address. */
export const uploadPicture = async (file: File, keepPng = false) => {
  const form = new FormData();
  form.append('file', await shrink(file, keepPng));
  return (await api<{ url: string }>('/upload', 'POST', form)).url;
};

export const isPicture = (file: File) => file.type.startsWith('image/') || /\.hei[cf]$/i.test(file.name);
