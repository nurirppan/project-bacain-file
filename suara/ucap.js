// Mengubah tulisan jadi ejaan yang siap diucapkan: angka, tanggal, jam, uang, satuan, simbol.
// Model suaranya sering salah membaca digit, jadi semua angka ditulis dengan huruf dulu di sini.

const SAT = ['nol', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan'];
const BLN = ['', 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

export function terbilang(n) {
  n = Math.floor(n);
  if (n < 10) return SAT[n];
  if (n === 10) return 'sepuluh';
  if (n === 11) return 'sebelas';
  if (n < 20) return SAT[n - 10] + ' belas';
  const sisa = (bagi, kata) => kata + (n % bagi ? ' ' + terbilang(n % bagi) : '');
  if (n < 100) return sisa(10, SAT[Math.floor(n / 10)] + ' puluh');
  if (n < 200) return sisa(100, 'seratus');
  if (n < 1000) return sisa(100, SAT[Math.floor(n / 100)] + ' ratus');
  if (n < 2000) return sisa(1000, 'seribu');
  if (n < 1e6) return sisa(1000, terbilang(n / 1000) + ' ribu');
  if (n < 1e9) return sisa(1e6, terbilang(n / 1e6) + ' juta');
  if (n < 1e12) return sisa(1e9, terbilang(n / 1e9) + ' miliar');
  return sisa(1e12, terbilang(n / 1e12) + ' triliun');
}
const eja = d => [...d].map(c => SAT[+c]).join(' ');
// Nomor panjang (telepon, NIM) dibaca satu-satu, dijeda tiap empat angka
const ejaPanjang = d => (d.match(/.{1,4}/g) || []).map(eja).join(', ');
const bulat = d => d.length > 15 || (d.length > 1 && d[0] === '0') ? ejaPanjang(d) : terbilang(+d);
// "1.250", "1.250.000", "87,5", "3.14", "1,250,000"
export function angka(s, titik) {
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s) && !titik) { const [a, b] = s.split(','); return terbilang(+a.replace(/\./g, '')) + (b ? ' koma ' + eja(b) : ''); }
  if (/^\d{1,3}(,\d{3}){2,}$/.test(s)) return terbilang(+s.replace(/,/g, ''));
  if (/^\d+,\d+$/.test(s)) { const [a, b] = s.split(','); return bulat(a) + ' koma ' + eja(b); }
  if (/^\d+(\.\d+)+$/.test(s)) { const p = s.split('.'); return p.length === 2 && !titik ? bulat(p[0]) + ' koma ' + eja(p[1]) : p.map(x => x.length > 1 && x[0] === '0' ? eja(x) : bulat(x)).join(' titik '); }
  return bulat(s.replace(/\D/g, ''));
}
const N = '\\d+(?:[.,]\\d+)*';
const romawi = r => { const V = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 }; let t = 0; for (let i = 0; i < r.length; i++) t += V[r[i]] < (V[r[i + 1]] || 0) ? -V[r[i]] : V[r[i]]; return t; };
const jam = (h, m) => terbilang(+h) + (+m ? (+m < 10 ? ' lewat ' : ' ') + terbilang(+m) : '');
const tahun = y => terbilang(+y);
const tgl = (d, m, y) => `${terbilang(+d)} ${BLN[+m]} ${tahun(y)}`;
const urutan = n => n === 1 ? 'pertama' : 'ke' + terbilang(n);

const UNIT = {
  km: 'kilometer', m: 'meter', cm: 'sentimeter', mm: 'milimeter', kg: 'kilogram', gr: 'gram', g: 'gram', mg: 'miligram', l: 'liter', ml: 'mililiter', ha: 'hektare',
  kb: 'kilobita', mb: 'megabita', gb: 'gigabita', tb: 'terabita', kbps: 'kilobit per detik', mbps: 'megabit per detik', gbps: 'gigabit per detik',
  hz: 'hertz', khz: 'kilohertz', mhz: 'megahertz', ghz: 'gigahertz', ms: 'milidetik', fps: 'frame per detik', px: 'piksel', w: 'watt', kw: 'kilowatt', kwh: 'kilowatt jam', v: 'volt', mah: 'miliampere jam', rpm: 'putaran per menit'
};
const PER = { jam: 'jam', h: 'jam', detik: 'detik', dtk: 'detik', s: 'detik', menit: 'menit', mnt: 'menit', hari: 'hari', bulan: 'bulan', bln: 'bulan', tahun: 'tahun', thn: 'tahun', orang: 'orang', m: 'meter', kg: 'kilogram' };
const UANG = { rp: 'rupiah', idr: 'rupiah', '$': 'dolar', usd: 'dolar', 'us$': 'dolar', '€': 'euro', eur: 'euro', '£': 'pound', '¥': 'yen', rm: 'ringgit', 's$': 'dolar Singapura' };
const BESAR = { rb: 'ribu', ribu: 'ribu', jt: 'juta', juta: 'juta', m: 'miliar', miliar: 'miliar', milyar: 'miliar', t: 'triliun', triliun: 'triliun', k: 'ribu' };
const SEBELUM_TITIK = /(?:\b(?:versi|version|ver|v|bab|subbab|sub-bab|gambar|tabel|pasal|poin|bagian|nomor|lampiran|python|java|php|node|laravel|android|ios|windows|bootstrap|react|vue|css|html|http|usb|bluetooth|mysql|go|ruby|kotlin|swift|angular|unity)\s*)$/i;

export function ucap(t) {
  let s = ' ' + t.normalize('NFC') + ' ';
  s = s.replace(/[\u2018\u2019\u00b4`]/g, "'").replace(/[\u201c\u201d"«»]/g, '').replace(/\u2026/g, '...').replace(/[\u2010\u2011\u00ad]/g, '-').replace(/\u00a0/g, ' ');
  // tanggal dan jam
  s = s.replace(/\b(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])\b/g, (a, y, m, d) => tgl(d, m, y));
  s = s.replace(/\b(0?[1-9]|[12]\d|3[01])([/-])(0?[1-9]|1[0-2])\2(\d{4})\b/g, (a, d, _, m, y) => tgl(d, m, y));
  s = s.replace(/\b(pukul|jam)\s+([01]?\d|2[0-4])[.:]([0-5]\d)(?:\s*[-\u2013\u2014]\s*([01]?\d|2[0-4])[.:]([0-5]\d))?/gi, (a, k, h, m, h2, m2) => `${k} ${jam(h, m)}` + (h2 ? ` sampai ${jam(h2, m2)}` : ''));
  s = s.replace(/\b([01]?\d|2[0-4])[.:]([0-5]\d)(?:\s*[-\u2013\u2014]\s*([01]?\d|2[0-4])[.:]([0-5]\d))?(?=\s*(?:WIB|WITA|WIT)\b)/g, (a, h, m, h2, m2) => jam(h, m) + (h2 ? ` sampai ${jam(h2, m2)}` : ''));
  s = s.replace(/\b([01]?\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?\b/g, (a, h, m, d) => jam(h, m) + (d ? ` lewat ${terbilang(+d)} detik` : ''));
  // rentang: 10-20, 2020–2024
  s = s.replace(new RegExp(`(^|[^\\w.,/-])(${N})\\s*[\\u2013\\u2014]\\s*(?=\\d)`, 'g'), '$1$2 sampai ').replace(/(^|[^\w.,/-])(\d{1,4})-(\d{1,4})(?![\w-]|[.,]\d)/g, '$1$2 sampai $3');
  // uang
  s = s.replace(new RegExp(`(Rp|IDR|US\\$|S\\$|USD|EUR|RM|[$€£¥])\\.?\\s?(${N})(?:,-)?(?:\\s?(ribu|rb|juta|jt|miliar|milyar|triliun|[KMT])\\b)?`, 'gi'), (a, u, n, b, at) => ` ${angka(n)}${b ? ' ' + BESAR[b.toLowerCase()] : ''} ${UANG[u.toLowerCase()]} `);
  // persen, derajat, satuan
  s = s.replace(new RegExp(`(${N})\\s?%`, 'g'), (a, n) => `${angka(n)} persen`);
  s = s.replace(new RegExp(`(${N})\\s?°\\s?([CF])?\\b`, 'g'), (a, n, c) => `${angka(n)} derajat${c === 'C' ? ' Celsius' : c === 'F' ? ' Fahrenheit' : ''}`);
  s = s.replace(new RegExp(`\\b(${N})\\s?(${Object.keys(UNIT).sort((a, b) => b.length - a.length).join('|')})(²|³|2|3)?(?:/(${Object.keys(PER).sort((a, b) => b.length - a.length).join('|')}))?(?![\\w'/-])`, 'gi'), (a, n, u, p, per) => {
    const k = u.toLowerCase(); if (/^[MGVWL]$/.test(u) && !p && !per) return a;                      // "5 M" bukan lima meter
    return `${angka(n)} ${UNIT[k]}${p ? (p === '²' || p === '2' ? ' persegi' : ' kubik') : ''}${per ? ' per ' + PER[per.toLowerCase()] : ''}`;
  });
  // urutan, angka Romawi, pecahan
  s = s.replace(/\bke-(\d+)\b/gi, (a, n) => urutan(+n)).replace(/\bke-([IVXLC]+)\b/g, (a, r) => urutan(romawi(r)));
  s = s.replace(/\b(Bab|BAB|Pasal|PASAL|Bagian|Tahap|Semester|Kelas|Tingkat|Abad|Dunia|Siklus|Tabel|Lampiran|Jilid|Volume|Seri|Golongan|Tipe|Level|Triwulan|Kuartal|bab|pasal|bagian|tahap|semester|kelas|tingkat|abad|siklus|tabel|lampiran|jilid|golongan|tipe|triwulan|kuartal)\s+([IVXL]+)\b/g, (a, k, r) => `${k} ${terbilang(romawi(r))}`);
  s = s.replace(/(^|[\s(])(\d)\/(\d)(?=[\s).,;:!?])/g, (a, p, x, y) => p + (x === '1' && y === '2' ? 'setengah' : `${SAT[+x]} per ${SAT[+y]}`));
  // hitungan dan simbol
  s = s.replace(/(\d)\s*[x×*]\s*(?=\d)/g, '$1 kali ').replace(/(\d)\s*[÷:]\s*(?=\d)/g, '$1 dibagi ').replace(/(\d)\s*\+\s*(?=\d)/g, '$1 tambah ').replace(/(\d)\s+[-\u2212]\s+(?=\d)/g, '$1 kurang ');
  s = s.replace(/(^|[\s(=])[-\u2212](?=\d)/g, '$1minus ').replace(/\s*(?:<=|≤)\s*/g, ' kurang dari atau sama dengan ').replace(/\s*(?:>=|≥)\s*/g, ' lebih dari atau sama dengan ').replace(/\s*(?:!=|≠)\s*/g, ' tidak sama dengan ')
    .replace(/\s*(?:->|=>|-->|→|⇒|➜)\s*/g, ', ').replace(/\s*(?:<-|←)\s*/g, ', ').replace(/\s*==?=?\s*/g, ' sama dengan ').replace(/\s+<\s+/g, ' kurang dari ').replace(/\s+>\s+/g, ' lebih dari ').replace(/±\s*/g, ' kurang lebih ').replace(/≈\s*/g, ' kira-kira ').replace(/~\s*(?=\d)/g, ' sekitar ')
    .replace(/#(?=\d)/g, 'nomor ').replace(/\s*&\s*/g, ' dan ').replace(/(\w)\+\+/g, '$1 plus plus').replace(/\bC#/g, 'C sharp').replace(/\b(\d+)\^(\d+)\b/g, '$1 pangkat $2').replace(/(\d)²/g, '$1 kuadrat').replace(/(\w)²/g, '$1 kuadrat').replace(/(\w)³/g, '$1 pangkat tiga').replace(/√/g, ' akar ').replace(/∞/g, ' tak hingga ').replace(/π/g, ' pi ');
  // nama file dan kode: index.html, user_id, getUserName, dan/atau
  s = s.replace(/([A-Za-z][\w-]*)\.(?=[A-Za-z]{1,5}\b(?!\.\s*[A-Z]))(?=[a-z])/g, '$1 titik ').replace(/_+/g, ' ').replace(/([a-z])([A-Z][a-z])/g, '$1 $2');
  s = s.replace(/\bdan\/atau\b/gi, 'dan atau').replace(/([A-Za-z])\s*\/\s*(?=[A-Za-z])/g, '$1 atau ');
  // sisa angka
  s = s.replace(new RegExp(N, 'g'), (n, at) => { const x = n.replace(/[.,]$/, ''), before = s.slice(Math.max(0, at - 14), at); return (/[A-Za-z]$/.test(before) ? ' ' : '') + angka(x, SEBELUM_TITIK.test(before) || /^\s*$/.test(s.slice(0, at)) && /^\d+(\.\d{1,2})+$/.test(x)) + (/^[A-Za-z]/.test(s.slice(at + n.length)) ? ' ' : ''); });
  // tanda baca jadi jeda
  s = s.replace(/\s*[(\[{]\s*/g, ', ').replace(/\s*[)\]}]\s*(?=[.,;:!?])/g, '').replace(/\s*[)\]}]\s*/g, ', ').replace(/\s+[-\u2013\u2014]+\s+/g, ', ').replace(/[\u2013\u2014]/g, ', ').replace(/[*#|\\/<>^~=+@$%{}•·]/g, m => m === '@' ? ' at ' : m === '+' ? ' plus ' : ' ');
  // Kata Berhuruf Besar lebih sering salah ucap, jadi dikecilkan. Singkatan seperti UML dan HTML dibiarkan
  const besar = (s.match(/\p{Lu}/gu) || []).length, teriak = besar > 8 && besar > 0.7 * (s.match(/\p{L}/gu) || []).length;
  s = s.replace(/\p{L}+/gu, w => /^\p{Lu}\p{Ll}+$/u.test(w) || (/^\p{Lu}+$/u.test(w) && /[AEIOU]/.test(w) && (w.length > 4 || (teriak && w.length > 2))) ? w.toLowerCase() : w);
  s = s.replace(/\s+/g, ' ').replace(/\s+([.,;:!?])/g, '$1').replace(/(?:,\s*){2,}/g, ', ').replace(/([.;:!?]),/g, '$1').replace(/,([.;:!?])/g, '$1').replace(/^[\s,;:.]+/, '').replace(/[\s,;:]+$/, '').trim();
  return s;
}

// Kalimat panjang dipotong di tanda baca supaya mesinnya stabil
export function potong(t, max = 180) {
  const out = [];
  let r = t.trim();
  while (r.length > max) {
    const w = r.slice(0, max + 1);
    let k = Math.max(...[...w.matchAll(/[.;:!?,]\s/g)].map(m => m.index + 1), -1);
    if (k < max * 0.35) { const j = Math.max(...[...w.matchAll(/\s(?=(?:dan|atau|yang|karena|sehingga|untuk|dengan|agar|supaya|tetapi|serta|ketika|jika|kemudian|lalu)\s)/g)].map(m => m.index), -1); if (j > max * 0.35) k = j; }
    if (k < max * 0.35) k = w.lastIndexOf(' ');
    if (k <= 0) k = max;
    out.push(r.slice(0, k).trim());
    r = r.slice(k).trim();
  }
  if (r) out.push(r);
  return out;
}
