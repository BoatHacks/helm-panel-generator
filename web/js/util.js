// SPDX-License-Identifier: Apache-2.0
// Small pure helpers: share links, file names, number input.

/** "#l=<base64url>" from layout JSON text. */
export function encodeLayout(json) {
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return '#l=' + btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Layout JSON text from a location hash, or null. */
export function decodeLayout(hash) {
  const m = /^#l=([A-Za-z0-9_-]+)$/.exec(hash || '');
  if (!m) return null;
  try {
    const b64 = m[1].replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(b64 + '==='.slice((b64.length + 3) % 4));
    return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
  } catch (e) {
    return null;
  }
}

/** File name part from a layout name. */
export function slug(name) {
  const s = String(name || '').toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-');
  return s || 'layout';
}

/** Number from a text field, comma or point as decimal mark. undefined when it is not a plain number. */
export function parseNumber(text) {
  const t = String(text).trim().replace(',', '.');
  if (!/^-?\d+(\.\d+)?$/.test(t)) return undefined;
  return Number(t);
}
