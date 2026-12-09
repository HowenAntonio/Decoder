// Base64 yang aman untuk Unicode, mendukung varian URL-safe (base64url).
export function encodeBase64(str, urlSafe = false) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  let out = btoa(bin);
  if (urlSafe) out = out.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return out;
}

export function decodeBase64(input) {
  let s = input.trim().replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  s += '='.repeat((4 - (s.length % 4)) % 4);
  const bin = atob(s);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

// ---------- Dukungan file (data biner) ----------

export function bytesToBase64(bytes, urlSafe = false) {
  let bin = '';
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK));
  let out = btoa(bin);
  if (urlSafe) out = out.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return out;
}

// Menerima Base64 biasa, base64url, atau data URI ("data:image/png;base64,....")
export function parseBase64Input(input) {
  let s = input.trim();
  let mime = '';
  const m = /^data:([^;,]*)((?:;[^;,]*)*),/i.exec(s);
  if (m) {
    mime = m[1].toLowerCase();
    s = s.slice(m[0].length);
  }
  s = s.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  s += '='.repeat((4 - (s.length % 4)) % 4);
  const bin = atob(s);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return { bytes, mime };
}

export function wrapLines(s, width = 76) {
  return s.replace(new RegExp(`(.{${width}})`, 'g'), '$1\n').trimEnd();
}

const MIME_EXT = {
  'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp', 'image/svg+xml': 'svg',
  'image/bmp': 'bmp', 'image/x-icon': 'ico', 'application/pdf': 'pdf', 'application/zip': 'zip',
  'application/gzip': 'gz', 'application/json': 'json', 'text/plain': 'txt', 'text/html': 'html',
  'text/csv': 'csv', 'audio/mpeg': 'mp3', 'video/mp4': 'mp4', 'application/octet-stream': 'bin',
};
export const extFromMime = (mime) => MIME_EXT[mime] ?? (mime.split('/')[1]?.replace(/[^a-z0-9]/g, '') || 'bin');

const startsWith = (b, sig, off = 0) => sig.every((v, i) => b[off + i] === v);
const ascii = (b, off, len) => String.fromCharCode(...b.subarray(off, off + len));

// Tebak tipe file dari byte awal (magic number)
export function sniffType(b) {
  if (startsWith(b, [0x89, 0x50, 0x4e, 0x47])) return 'image/png';
  if (startsWith(b, [0xff, 0xd8, 0xff])) return 'image/jpeg';
  if (ascii(b, 0, 4) === 'GIF8') return 'image/gif';
  if (ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 4) === 'WEBP') return 'image/webp';
  if (ascii(b, 0, 4) === '%PDF') return 'application/pdf';
  if (startsWith(b, [0x50, 0x4b, 0x03, 0x04])) return 'application/zip'; // juga docx/xlsx/pptx
  if (startsWith(b, [0x1f, 0x8b])) return 'application/gzip';
  if (ascii(b, 0, 3) === 'ID3' || startsWith(b, [0xff, 0xfb])) return 'audio/mpeg';
  if (ascii(b, 4, 4) === 'ftyp') return 'video/mp4';
  if (ascii(b, 0, 2) === 'BM') return 'image/bmp';
  if (startsWith(b, [0, 0, 1, 0])) return 'image/x-icon';
  try {
    const t = new TextDecoder('utf-8', { fatal: true }).decode(b.subarray(0, 4096));
    // eslint-disable-next-line no-control-regex
    if (!/[\x00-\x08\x0e-\x1f]/.test(t)) {
      const head = t.trimStart().slice(0, 100).toLowerCase();
      if (head.startsWith('<svg') || (head.startsWith('<?xml') && t.includes('<svg'))) return 'image/svg+xml';
      if (head.startsWith('<!doctype html') || head.startsWith('<html')) return 'text/html';
      if (/^[\[{]/.test(head)) return 'application/json';
      return 'text/plain';
    }
  } catch {}
  return 'application/octet-stream';
}

export function formatBytes(n) {
  return n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(2)} MB`;
}
