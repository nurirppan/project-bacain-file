// Mesin suara Bacain. Jalan di Web Worker supaya halaman tetap lancar.
// Modelnya Supertonic 3 (lihat LISENSI.txt), dijalankan di laptop lewat ONNX Runtime Web. Teks tidak dikirim ke mana-mana.
//
// Pesan masuk : {t:'cek'} {t:'siap'} {t:'baca',id,teks,suara,gain,langkah,jeda,laju} {t:'sisakan',ids}
// Pesan keluar: {t:'cek',ada} {t:'maju',dapat,total} {t:'siap',ms} {t:'jadi',id,wav,mulut,detik,ms} {t:'dibuang',ids} {t:'gagal',id?,pesan}
import * as ort from './ort.wasm.bundle.min.mjs';
import { ucap, potong } from './ucap.js';

const WASM = 'ort-wasm-simd-threaded.wasm';
const kirim = (m, alih) => postMessage(m, alih || []);

/* ---------- Simpanan di browser ---------- */
let dbP = null;
const mem = new Map();                                             // cadangan kalau IndexedDB dimatikan
const db = () => dbP || (dbP = new Promise(ok => {
  try {
    const q = indexedDB.open('bacain-suara', 1);
    q.onupgradeneeded = () => q.result.createObjectStore('f');
    q.onsuccess = () => ok(q.result);
    q.onerror = q.onblocked = () => ok(null);
  } catch (e) { ok(null); }
}));
const tx = async (mode, f) => { const d = await db(); if (!d) return undefined; return new Promise((ok, no) => { const x = d.transaction('f', mode), r = f(x.objectStore('f')); x.oncomplete = () => ok(r && r.result); x.onerror = x.onabort = () => no(x.error || new Error('simpanan penuh')); }); };
const baca = async k => { if (mem.has(k)) return mem.get(k); try { return await tx('readonly', s => s.get(k)); } catch (e) { return undefined; } };
const simpan = async (k, v) => { try { if (!(await db())) throw 0; await tx('readwrite', s => s.put(v, k)); } catch (e) { mem.set(k, v); } };
const buang = async ks => { ks.forEach(k => mem.delete(k)); try { await tx('readwrite', s => { ks.forEach(k => s.delete(k)); }); } catch (e) {} };

/* ---------- Unduh dan bongkar ---------- */
const B64 = new Uint8Array(256).fill(255);
[...'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'].forEach((c, i) => { B64[c.charCodeAt(0)] = i; });
async function* aliran(url) {
  const r = await fetch(new URL(url, import.meta.url));
  if (!r.ok) throw new Error('unduhan gagal (' + r.status + ')');
  if (!r.body) { yield new Uint8Array(await r.arrayBuffer()); return; }
  const g = r.body.getReader();
  for (;;) { const { done, value } = await g.read(); if (done) return; yield value; }
}
// Baris pertama tiap file adalah keterangan, sisanya base64
async function unduhBagian(url, n, maju) {
  const out = new Uint8Array(n);
  let o = 0, acc = 0, k = 0, ket = true;
  for await (const v of aliran(url)) {
    let i = 0;
    const L = v.length, o0 = o;
    if (ket) { while (i < L && v[i] !== 10) i++; if (i === L) continue; ket = false; i++; }
    for (; i < L; i++) {
      const b = B64[v[i]];
      if (b === 255) continue;
      acc = acc << 6 | b;
      if (++k === 4) { out[o++] = acc >> 16 & 255; out[o++] = acc >> 8 & 255; out[o++] = acc & 255; acc = 0; k = 0; }
    }
    maju(o - o0);
  }
  if (k === 2) out[o++] = acc >> 4 & 255;
  if (k === 3) { out[o++] = acc >> 10 & 255; out[o++] = acc >> 2 & 255; }
  if (o !== n) throw new Error('unduhan terpotong');
  return out;
}
async function unduhMentah(url, maju) {
  const p = [];
  let n = 0;
  for await (const v of aliran(url)) { p.push(v); n += v.length; maju(v.length); }
  const out = new Uint8Array(n);
  n = 0;
  for (const v of p) { out.set(v, n); n += v.length; }
  return out;
}
// Bobot disimpan 5 atau 6 bit per angka; di sini dikembalikan ke 8 bit
function bongkar(src, p, b, rows, cols, out, o) {
  const mul = p, half = 1 << (b - 1), mask = (1 << b) - 1;
  p += ((rows + 31) >> 5) * cols;
  let acc = 0, nb = 0;
  for (let i = 0; i < rows; i++) {
    const m = mul + (i >> 5) * cols;
    for (let j = 0; j < cols; j++) {
      if (nb < b) { acc |= src[p++] << nb; nb += 8; }
      const r = (((acc & mask) - half) * src[m + j] + 8) >> 4;
      acc >>>= b; nb -= b;
      out[o++] = r > 127 ? 127 : r < -127 ? -127 : r;
    }
  }
}
async function pasang() {
  const info = await (await fetch(new URL('info.json', import.meta.url))).json();
  if ((await baca('v')) === info.v) return;
  const total = info.bytes + info.wasm;
  let dapat = 0, t0 = 0;
  const maju = n => { dapat += n; const t = Date.now(); if (t - t0 > 120 || dapat >= total) { t0 = t; kirim({ t: 'maju', dapat, total }); } };
  const key = i => `${info.v}/${i}`, bag = [];
  // Tiap bagian langsung disimpan, jadi kalau internet putus unduhannya bisa dilanjutkan
  let wasm = await baca('wasm/' + info.wasm);
  if (wasm) maju(info.wasm); else { wasm = await unduhMentah(WASM, maju); await simpan('wasm/' + info.wasm, wasm); }
  for (let i = 0; i < info.parts.length; i++) {
    const [f, n] = info.parts[i];
    let b = await baca(key(i));
    if (b) maju(n); else { b = await unduhBagian(f, n, maju); await simpan(key(i), b); }
    bag.push(b);
  }
  const all = new Uint8Array(info.bytes);
  let o = 0;
  while (bag.length) { const b = bag.shift(); all.set(b, o); o += b.length; }
  const hl = new DataView(all.buffer).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(all.subarray(4, 4 + hl))), dt = 4 + hl;
  for (const [k, m] of Object.entries(head.models)) {
    const x = new Uint8Array(m.n), x8 = new Int8Array(x.buffer);
    for (const [to, len, bits, rows, cols, from] of m.x) { if (bits) bongkar(all, dt + from, bits, rows, cols, x8, to); else x.set(all.subarray(dt + from, dt + from + len), to); }
    await simpan(k, { g: all.slice(dt + m.g[0], dt + m.g[0] + m.g[1]), x });
  }
  const suara = {};
  for (const [k, [a, b]] of Object.entries(head.voices)) suara[k] = { ttl: new Float32Array(all.slice(dt + a, dt + a + 51200).buffer), dp: new Float32Array(all.slice(dt + b, dt + b + 512).buffer) };
  await simpan('meta', { cfg: head.cfg, chars: head.chars, suara, wasm: info.wasm });
  await simpan('v', info.v);
  await buang(info.parts.map((_, i) => key(i)));
}

/* ---------- Menyalakan mesin ---------- */
let S = null, meta = null, siapP = null;
const siap = () => siapP || (siapP = (async () => {
  const t0 = performance.now();
  await pasang();
  meta = await baca('meta');
  ort.env.wasm.numThreads = 1;
  ort.env.logLevel = 'error';
  ort.env.wasm.wasmBinary = (await baca('wasm/' + meta.wasm)).buffer;
  const s = {};
  for (const k of ['dp', 'te', 've', 'vo']) {
    const m = await baca(k);
    s[k] = await ort.InferenceSession.create(m.g, { executionProviders: ['wasm'], graphOptimizationLevel: 'all', externalData: [{ path: k + '.bin', data: m.x }] });
  }
  S = s;
  kirim({ t: 'siap', ms: Math.round(performance.now() - t0) });
})().catch(e => { siapP = null; throw e; }));

/* ---------- Teks jadi suara ---------- */
const F = (d, s) => new ort.Tensor('float32', d, s), satu = n => new Float32Array(n).fill(1);
function kode(t) {
  const out = [1];
  out.length = 0;
  for (const c of `<id>${t}</id>`.normalize('NFKD')) { const k = meta.chars[c.codePointAt(0)]; if (k !== undefined) out.push(BigInt(k)); }
  return BigInt64Array.from(out);
}
function acak(benih) {                                             // derau yang sama untuk kalimat yang sama
  let a = 2166136261;
  for (let i = 0; i < benih.length; i++) a = Math.imul(a ^ benih.charCodeAt(i), 16777619);
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
async function gelombang(teks, suara, langkah, laju) {
  const g = meta.suara[suara], { sr, chunk, dim } = meta.cfg;
  const t = /[.!?;:,)…]$/.test(teks) ? teks : teks + '.';
  const ids = kode(t), T = ids.length;
  const text_ids = new ort.Tensor('int64', ids, [1, T]), text_mask = F(satu(T), [1, 1, T]), style_ttl = F(g.ttl, [1, 50, 256]);
  const detik = (await S.dp.run({ text_ids, style_dp: F(g.dp, [1, 8, 16]), text_mask })).duration.data[0] / (1.05 * laju);
  const text_emb = (await S.te.run({ text_ids, style_ttl, text_mask })).text_emb;
  const n = Math.max(1, Math.floor(detik * sr)), L = Math.ceil(n / chunk), z = new Float32Array(dim * L), r = acak(suara + t);
  for (let i = 0; i < z.length; i += 2) { const u = Math.sqrt(-2 * Math.log(Math.max(1e-7, r()))), v = 2 * Math.PI * r(); z[i] = u * Math.cos(v); if (i + 1 < z.length) z[i + 1] = u * Math.sin(v); }
  let noisy_latent = F(z, [1, dim, L]);
  const latent_mask = F(satu(L), [1, 1, L]), total_step = F(Float32Array.of(langkah), [1]);
  for (let i = 0; i < langkah; i++) noisy_latent = (await S.ve.run({ noisy_latent, text_emb, style_ttl, latent_mask, text_mask, current_step: F(Float32Array.of(i), [1]), total_step })).denoised_latent;
  return rapikan((await S.vo.run({ latent: noisy_latent })).wav_tts.data.subarray(0, n), sr);
}
// Buang hening di ujung, haluskan awal dan akhirnya supaya tidak ada bunyi klik
function rapikan(w, sr) {
  const h = Math.round(sr / 100), ada = i => { let s = 0; for (let j = i; j < i + h && j < w.length; j++) s += w[j] * w[j]; return s / h > 4e-5; };
  let a = 0, b = w.length;
  while (a < b - h && !ada(a)) a += h;
  while (b > a + h && !ada(b - h)) b -= h;
  a = Math.max(0, a - 3 * h); b = Math.min(w.length, b + 6 * h);
  const o = w.slice(a, b), f = Math.min(h, o.length >> 1);
  for (let i = 0; i < f; i++) { o[i] *= i / f; o[o.length - 1 - i] *= i / f; }
  return o;
}
function wavMulut(bag, sr, jeda, gain) {
  const sela = Math.round(sr * 0.14), akhir = Math.round(sr * jeda / 1000);
  const n = bag.reduce((a, b) => a + b.length, 0) + sela * (bag.length - 1) + akhir;
  const buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf), pcm = new Int16Array(buf, 44), tulis = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  tulis(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); tulis(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); tulis(36, 'data'); v.setUint32(40, n * 2, true);
  let o = 0;
  for (const b of bag) { for (let i = 0; i < b.length; i++) { const x = b[i] * gain; pcm[o++] = (x > 0.98 ? 0.98 : x < -0.98 ? -0.98 : x) * 32767; } o += sela; }
  // bukaan mulut, 25 kali per detik
  const h = Math.round(sr / 25), mulut = new Uint8Array(Math.ceil(n / h));
  for (let i = 0; i < mulut.length; i++) { let s = 0; for (let j = i * h; j < (i + 1) * h && j < n; j += 4) s += (pcm[j] / 32768) ** 2; mulut[i] = Math.min(255, Math.sqrt(s / (h / 4)) * 1100); }
  return { wav: buf, mulut, detik: n / sr };
}

/* ---------- Antrean ---------- */
const antre = [];
let sibuk = false;
async function jalan() {
  if (sibuk) return;
  sibuk = true;
  while (antre.length) {
    const d = antre.shift();
    try {
      await siap();
      const t0 = performance.now(), bag = [];
      for (const p of potong(ucap(d.teks))) if (/[\p{L}\p{N}]/u.test(p)) bag.push(await gelombang(p, d.suara, d.langkah || 6, d.laju || 1));
      const h = wavMulut(bag.length ? bag : [new Float32Array(2000)], meta.cfg.sr, d.jeda == null ? 280 : d.jeda, d.gain || 1);
      kirim({ t: 'jadi', id: d.id, ...h, ms: performance.now() - t0 }, [h.wav, h.mulut.buffer]);
    } catch (e) { kirim({ t: 'gagal', id: d.id, pesan: String(e && e.message || e) }); }
  }
  sibuk = false;
}
onmessage = async ({ data: d }) => {
  if (d.t === 'baca') { antre.push(d); jalan(); }
  else if (d.t === 'sisakan') { const ids = []; for (let i = antre.length - 1; i >= 0; i--) if (!d.ids.includes(antre[i].id)) ids.push(antre.splice(i, 1)[0].id); if (ids.length) kirim({ t: 'dibuang', ids }); }
  else if (d.t === 'siap') { try { await siap(); } catch (e) { kirim({ t: 'gagal', pesan: String(e && e.message || e) }); } }
  else if (d.t === 'cek') { const v = await baca('v'); let ada = false; try { ada = !!v && v === (await (await fetch(new URL('info.json', import.meta.url))).json()).v; } catch (e) { ada = !!v; } kirim({ t: 'cek', ada }); }
};
