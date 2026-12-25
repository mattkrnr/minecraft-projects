// The locked project is stored encrypted, so its contents can't be read from the site's code.
// The key comes from the password, which isn't saved in the repo.
const ROUNDS = 600000;
const b64 = (u) => { let s = ''; for (const b of u) s += String.fromCharCode(b); return btoa(s); };
const raw = (s) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const pipe = async (u, stream) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(stream)).arrayBuffer());
async function key(password, salt, rounds) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password.trim().toLowerCase()), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: rounds }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export async function seal(value, password) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(password, salt, ROUNDS), await pipe(new TextEncoder().encode(JSON.stringify(value)), new CompressionStream('gzip')));
  return { rounds: ROUNDS, zip: true, salt: b64(salt), iv: b64(iv), data: b64(new Uint8Array(data)) };
}
/** Throws if the password is wrong. */
export async function open(box, password) {
  const data = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw(box.iv) }, await key(password, raw(box.salt), box.rounds), raw(box.data));
  return JSON.parse(new TextDecoder().decode(box.zip ? await pipe(data, new DecompressionStream('gzip')) : data));
}
