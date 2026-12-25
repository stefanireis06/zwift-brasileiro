// Quem abre o app é visitante. O plano de treino da dona fica em data/plano.enc, cifrado com AES-GCM,
// e só abre com o código dela: pelo link #eu=CODIGO ou digitado uma vez na tela inicial.
const KEY = 'treino-br:eu';
const FILE = 'data/plano-2.enc'; // plano de 25/12/2026
const OLD = 'data/plano.enc'; // o anterior: serve só para reconhecer quem ainda está com o código antigo
const clean = (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function decrypt(code, file) {
  const { salt, iv, n, data } = await (await fetch(file)).json();
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64(salt), iterations: n, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  const out = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(iv) }, key, b64(data));
  return JSON.parse(new TextDecoder().decode(out));
}

export async function tryCode(raw) {
  const m = /eu=([^&]+)/.exec(String(raw)); // aceita o link inteiro colado
  const code = clean(m ? m[1] : raw);
  if (code.length < 12) return null;
  try {
    const data = await decrypt(code, FILE).catch(async () => (await decrypt(code, OLD), { old: true }));
    try {
      localStorage.setItem(KEY, code);
    } catch {}
    return data;
  } catch {
    return null;
  }
}

// Este aparelho já abriu o plano antes?
export function hasCode() {
  try {
    return /[#&]eu=/.test(location.hash) || !!localStorage.getItem(KEY);
  } catch {
    return false;
  }
}

export async function unlock() {
  const m = /[#&]eu=([^&]+)/.exec(location.hash);
  if (m) {
    history.replaceState(null, '', location.pathname + location.search); // o código não fica à vista na barra
    const d = await tryCode(m[1]);
    if (d) return d;
  }
  let saved = null;
  try {
    saved = localStorage.getItem(KEY);
  } catch {}
  return saved ? tryCode(saved) : null;
}
