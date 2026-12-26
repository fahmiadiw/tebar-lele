/* TAMPILAN PETA. Tidak menyentuh sumber data: hanya memakai hasil hitung(await muatData()). */
{
const $ = id => document.getElementById(id);
const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const angka = (n, d = 1) => Number(n || 0).toLocaleString("id-ID", { maximumFractionDigits: d });
const rp = n => "Rp " + angka(Math.round(n), 0);
const jt = n => n >= 1e6 ? "Rp " + angka(n / 1e6, n >= 1e8 ? 0 : 1) + " jt" : n >= 1e3 ? "Rp " + angka(n / 1e3, 0) + " rb" : rp(n);
const BLN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const tgl = s => { const d = keTgl(s); return d.getDate() + " " + BLN[d.getMonth()]; };
const IC = {
  alert: '<path d="M12 4 3 20h18L12 4Z"/><path d="M12 10v4M12 17.2v.1"/>', clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  sack: '<path d="M8 4h8l-1.2 3c2.4 1.4 4.2 4 4.2 7 0 3.6-3 6-7 6s-7-2.4-7-6c0-3 1.8-5.6 4.2-7L8 4Z"/>', fish: '<path d="M3 12c3-4.5 8-6 12-3.5l4.5-3v13L15 15.5C11 18 6 16.5 3 12Z"/><path d="M8.5 11v.1"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', naik: '<path d="m6 15 6-6 6 6"/>', turun: '<path d="m6 9 6 6 6-6"/>', chev: '<path d="m9 6 6 6-6 6"/>',
  wh: '<path d="M3 10 12 4l9 6v10H3V10Z"/><path d="M8 20v-6h8v6"/>', sprout: '<path d="M12 20v-8"/><path d="M12 12c0-3.5-2.5-5.5-6-5.5 0 3.5 2.5 5.5 6 5.5ZM12 14c0-3 2-5 5.5-5 0 3-2 5-5.5 5Z"/>'
};
const ico = (n, s = 21) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;
document.querySelectorAll("[data-ic]").forEach(e => e.innerHTML = ico(e.dataset.ic));
const DIAM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const NS = "http://www.w3.org/2000/svg", svg = $("denah"), stage = $("stage"), sheet = $("sheet");
const el = (t, a, p) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
let H, KOLAM, PETA, GUDANG, EXT, mode = "pakan", pilih = null;
const N = {}, IKAN = [], RIAK = [];
let PAKAN = null;

/* ---------- bentuk: hasil survei kalau ada, selebihnya denah sementara ---------- */
const lekuk = (x, y) => [x + 2.4 * Math.sin(y / 11), y + 2.2 * Math.sin(x / 12 + 1)];
function undian(s) { return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/* kotak jadi pinggiran tidak beraturan: sudut digeser ke dalam secara acak tapi tetap, lalu dihaluskan */
function takBeraturan([x, y, w, h], benih, bengkok) {
  const u = undian(benih * 97 + 13), a = m => u() * m, X = w * .16, Y = h * .2;
  let t = [[x + a(X), y + a(Y)], [x + w * (.35 + a(.3)), y + a(Y * .45)], [x + w - a(X), y + a(Y)], [x + w - a(X * .5), y + h * (.35 + a(.3))], [x + w - a(X), y + h - a(Y)], [x + w * (.35 + a(.3)), y + h - a(Y * .45)], [x + a(X), y + h - a(Y)], [x + a(X * .5), y + h * (.35 + a(.3))]];
  for (let n = 0; n < 2; n++) t = t.flatMap((p, i) => { const q = t[(i + 1) % t.length], s = n ? .25 : .16; return [[p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s], [q[0] - (q[0] - p[0]) * s, q[1] - (q[1] - p[1]) * s]]; });
  return bengkok ? t.map(p => lekuk(...p)) : t;
}
/* sudut petak asli dihaluskan sedikit */
const tumpul = t => t.flatMap((p, i) => [t[(i + t.length - 1) % t.length], t[(i + 1) % t.length]].map(q => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, n = Math.min(1.2, d * .2) / d; return [p[0] + (q[0] - p[0]) * n, p[1] + (q[1] - p[1]) * n]; }));
const batas = (T, s) => { const v = T.map(p => p[s]); return [Math.min(...v), Math.max(...v)]; };
/* titik di sepanjang garis, tiap 2 meter */
const rapat = t => t.flatMap((p, i) => { const q = t[i + 1]; if (!q) return [p]; const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 2) || 1; return Array.from({ length: n }, (_, j) => [p[0] + (q[0] - p[0]) * j / n, p[1] + (q[1] - p[1]) * j / n]); });
let SKETSA = false, BENTUK = null;
function susunBentuk(kolam) {
  const LB = 13, TG = 11, JR = 2.4, KOL = 4;
  kolam.forEach(k => { const t = BENTUK.kolam[k.asli.trim().toLowerCase()]; if (t) k.titik = tumpul(t); });
  SKETSA = !kolam.some(k => k.titik); let belum = [];
  /* ada di denah tapi belum ada di tab Ponds: digambar pucat, jadi kolam biasa begitu ditambahkan di Sheet */
  const dikenal = KOLAM.map(k => k.asli.trim().toLowerCase());
  Object.entries(BENTUK.kolam).forEach(([n, t]) => { if (!dikenal.includes(n)) BENTUK.lain.push({ nama: namaKolam(n).kode, titik: t }); });
  if (SKETSA) {
    kolam.forEach((k, i) => { const d = DENAH_SEMENTARA[k.kode]; if (d) k.titik = takBeraturan(d, i + 1, true); });
    kolam.filter(k => !k.titik).forEach((k, i) => k.titik = takBeraturan([(i % KOL) * (LB + JR), 88 + Math.floor(i / KOL) * (TG + JR), LB, TG], i + 31));
    const [x, y] = lekuk(...DENAH_SEMENTARA.gudang); GUDANG = { x, y };
  } else {
    BENTUK.lain.forEach(l => l.titik = tumpul(l.titik));
    /* yang belum ada di denah ditaruh di tempat kosong paling bawah, tidak menimpa kolam atau jalan */
    const isi = kolam.filter(k => k.titik).map(k => k.titik).concat(BENTUK.lain.map(l => l.titik)), semua = isi.flat(), [x0, x1] = batas(semua, 0), [y0, y1] = batas(semua, 1);
    const jl = BENTUK.jalan.flatMap(rapat);
    const tempat = (w, h) => {
      const bebas = (x, y) => !jl.some(p => p[0] > x - 3 && p[0] < x + w + 3 && p[1] > y - 3 && p[1] < y + h + 3) && !isi.some(t => { const [a, b] = batas(t, 0), [c, d] = batas(t, 1); return a < x + w + 1.5 && b > x - 1.5 && c < y + h + 1.5 && d > y - 1.5; });
      for (let y = y1 - h; ; y = y <= y0 ? y1 + 2 : y > y1 ? y + 2 : y - 1) for (let x = x1 - w; x >= x0; x--) if (bebas(x, y)) { isi.push([[x, y], [x + w, y + h]]); return [x, y]; }
    };
    belum = kolam.filter(k => !k.titik); belum.forEach((k, i) => k.titik = takBeraturan([...tempat(LB, TG), LB, TG], i + 31));
    if (BENTUK.gudang) GUDANG = { x: BENTUK.gudang[0], y: BENTUK.gudang[1] }; else { const [x, y] = tempat(12, 10); GUDANG = { x: x + 6, y: y + 4 }; }
  }
  const { x: gx, y: gy } = GUDANG;
  kolam.forEach(k => {
    const xs = k.titik.map(p => p[0]), ys = k.titik.map(p => p[1]); let a = 0, cx = 0, cy = 0;
    k.titik.forEach(([x1, y1], i) => { const [x2, y2] = k.titik[(i + 1) % k.titik.length], c = x1 * y2 - x2 * y1; a += c; cx += (x1 + x2) * c; cy += (y1 + y2) * c; });
    k.cx = cx / (3 * a); k.cy = cy / (3 * a); k.luas = Math.abs(a / 2);
    k.box = [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
  });
  const petak = kolam.flatMap(k => k.titik).concat(SKETSA ? [] : BENTUK.lain.flatMap(l => l.titik)), xs = batas(petak, 0).concat(gx - 5, gx + 5), ys = batas(petak, 1).concat(gy - 4, gy + 7);
  const p = 3.4, x0 = Math.min(...xs) - p, y0 = Math.min(...ys) - p;
  EXT = [x0, y0, Math.max(...xs) + p - x0, Math.max(...ys) + p - y0];
  const kurang = belum.map(k => k.nama).concat(BENTUK.gudang ? [] : "gudang");
  $("cap").textContent = SKETSA ? "Letak dan bentuk kolam masih karangan." : "Susunan kolam mengikuti sketsa, jarak antarblok didekatkan." + (kurang.length ? ` Letak ${kurang.join(" dan ")} masih perkiraan.` : "");
}
const matang = k => Math.min(k.umur / 90, 1);
const warna = k => k.kosong ? "var(--empty)" : `color-mix(in oklab, var(--ripe) ${Math.round(matang(k) * 100)}%, var(--young))`;

/* ---------- geometri ---------- */
function dalam(t, x, y) { let c = false; for (let i = 0, j = t.length - 1; i < t.length; j = i++) { const [xi, yi] = t[i], [xj, yj] = t[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
function tepi(t, x, y) { let m = 1e9; for (let i = 0; i < t.length; i++) { const [ax, ay] = t[i], [bx, by] = t[(i + 1) % t.length], dx = bx - ax, dy = by - ay, u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); m = Math.min(m, Math.hypot(x - ax - u * dx, y - ay - u * dy)); } return m; }
const muat = (k, x, y, m) => dalam(k.titik, x, y) && tepi(k.titik, x, y) > m;
function acak(k, m) { const [x, y, w, h] = k.box; for (let i = 0; i < 60; i++) { const a = x + Math.random() * w, b = y + Math.random() * h; if (muat(k, a, b, m)) return [a, b]; } return [k.cx, k.cy]; }

/* ---------- kamera ---------- */
let VB = [0, 0, 1, 1], PENUH = VB, VIEW = null, H0 = 0, kamera = 0, LS = 1;
const pasang = v => { VB = v; svg.setAttribute("viewBox", v.map(n => n.toFixed(3)).join(" ")); svg.style.touchAction = v[2] >= PENUH[2] * .99 && !pilih ? "pan-y" : "none"; }; /* saat semua kolam terlihat, usap ke atas tetap menggulung halaman */
function paskan([x, y, w, h], A) { if (w / h > A) { const n = w / A; return [x, y - (n - h) / 2, w, n]; } const n = h * A; return [x - (n - w) / 2, y, n, h]; }
function gerak(ke, ms = 600, usai) {
  cancelAnimationFrame(kamera); if (DIAM) { pasang(ke); usai && usai(); return; }
  const dari = VB.slice(), t0 = performance.now();
  const f = t => { const p = Math.max(0, Math.min((t - t0) / ms, 1)), e = 1 - Math.pow(1 - p, 3); pasang(dari.map((a, i) => a + (ke[i] - a) * e)); if (p < 1) kamera = requestAnimationFrame(f); else usai && usai(); };
  kamera = requestAnimationFrame(f);
}
function jepit(v) {
  const A = svg.clientWidth / H0, w = Math.max(10, Math.min(v[2], PENUH[2])), h = w / A; let cx = v[0] + v[2] / 2, cy = v[1] + v[3] / 2;
  const [x, y, W, T] = EXT; cx = w >= W ? x + W / 2 : Math.max(x + w / 2, Math.min(x + W - w / 2, cx)); cy = h >= T ? y + T / 2 : Math.max(y + h / 2, Math.min(y + T - h / 2, cy));
  return [cx - w / 2, cy - h / 2, w, h];
}
const rumah = () => VIEW ? jepit(VIEW) : PENUH;
/* kolam terpilih ditaruh di bagian peta yang tidak tertutup panel */
function lihatKolam(k) {
  const [x, y, w, h] = k.box, p = Math.max(w, h) * .14 + 1, W = svg.clientWidth, tampak = Math.max(150, Math.min(H0, innerHeight * .48 - 8));
  const b = paskan([x - p, y - p, w + p * 2, h + p * 2], W / tampak); return [b[0], b[1], b[2], b[2] * H0 / W];
}
function tataLetak(paksa) {
  const W = stage.clientWidth; if (!W) return;
  const t = Math.round(Math.max(320, Math.min(W * EXT[3] / EXT[2], innerHeight * .85)));
  if (paksa || Math.abs(t - H0) > 60) { H0 = t; svg.style.height = t + "px"; }
  PENUH = paskan(EXT, W / H0); pasang(PETA.includes(pilih) ? lihatKolam(pilih) : rumah()); tulisLabel();
}

/* ---------- gambar ---------- */
const BADAN = "M.5 0C.5 .1 .43 .135 .3 .125C.1 .105-.18 .065-.32 .03L-.32-.03C-.18-.065 .1-.105 .3-.125C.43-.135 .5-.1 .5 0Z";
const SIRIP = "M.2 .11 .1 .2 .06 .11ZM.2-.11 .1-.2 .06-.11Z", EKOR = "M0 .032C-.08 .045-.17 .075-.23 .055C-.21 .02-.21-.02-.23-.055C-.17-.075-.08-.045 0-.032Z";
const KUMIS = "M.47 .06Q.58 .1 .64 .2M.47-.06Q.58-.1 .64-.2M.43 .09Q.47 .17 .46 .26M.43-.09Q.47-.17 .46-.26";
function buatIkan(k, induk) {
  for (let i = 0; i < 4; i++) {
    const beda = .88 + Math.random() * .24, L = (.9 + 1.6 * matang(k)) * beda, g = el("g", { class: "fish" }, induk), e = el("g", {}, g);
    el("path", { d: EKOR }, e); el("path", { d: SIRIP }, g); el("path", { d: BADAN }, g); el("path", { class: "barb", d: KUMIS }, g);
    const [x, y] = acak(k, L * .5), [tx, ty] = acak(k, L * .5);
    const f = { k, g, e, L, beda, x, y, tx, ty, h: Math.random() * 6.28, v: 0, mx: L * (.35 + Math.random() * .35), jeda: Math.random(), ph: Math.random() * 6, cepat: 0 };
    IKAN.push(f); taruh(f, 0);
  }
}
function taruh(f, a) { f.g.setAttribute("transform", `translate(${f.x.toFixed(2)} ${f.y.toFixed(2)}) rotate(${(f.h * 57.3).toFixed(1)}) scale(${f.L.toFixed(2)})`); f.e.setAttribute("transform", `translate(-.31 0) rotate(${a.toFixed(1)})`); }
const putar = (dari, ke, maks) => { let d = ke - dari; d = Math.atan2(Math.sin(d), Math.cos(d)); return Math.max(-maks, Math.min(maks, d)); };
function renang(f, dt) {
  const makan = PAKAN && PAKAN.k === f.k;
  if (makan) { const s = PAKAN.b.filter(p => !p.habis); if (s.length && (!f.tuju || f.tuju.habis)) f.tuju = s[Math.floor(Math.random() * s.length)]; if (f.tuju) { f.tx = f.tuju.x; f.ty = f.tuju.y; } f.jeda = 0; f.cepat = .3; }
  const mx = f.mx * (f.cepat > 0 ? 2.6 : 1); f.cepat = Math.max(0, f.cepat - dt);
  if (f.jeda > 0) { f.jeda -= dt; f.v += (mx * .1 - f.v) * Math.min(1, dt * 3); }
  else {
    if (!makan && Math.hypot(f.tx - f.x, f.ty - f.y) < f.L * .6) { [f.tx, f.ty] = acak(f.k, f.L * .5); if (Math.random() < .35) f.jeda = .8 + Math.random() * 2; }
    f.h += putar(f.h, Math.atan2(f.ty - f.y, f.tx - f.x), (f.cepat ? 3.4 : 1.6) * dt); f.v += (mx - f.v) * Math.min(1, dt * 2);
  }
  const nx = f.x + Math.cos(f.h) * f.v * dt, ny = f.y + Math.sin(f.h) * f.v * dt;
  if (muat(f.k, nx, ny, f.L * .3)) { f.x = nx; f.y = ny; } else { f.h += putar(f.h, Math.atan2(f.k.cy - f.y, f.k.cx - f.x), 3 * dt); f.v *= .9; }
  f.ph += dt * (2.5 + 7 * f.v / f.mx); taruh(f, Math.sin(f.ph) * 18);
}
function riak(k, x, y, R) { if (DIAM || RIAK.length > 16) return; RIAK.push({ c: el("circle", { class: "splash", cx: x, cy: y, r: 0, "stroke-width": .07 }, N[k.id].fx), t: performance.now(), R }); }
let akhirT = 0, putaran = 0, tampakPeta = true;
function detak(t) {
  const dt = Math.min(Math.max(0, t - akhirT) / 1000, .05); akhirT = t;
  /* saat satu kolam terbuka, hanya ikan di kolam itu yang bergerak supaya ringan */
  if (tampakPeta) for (const f of IKAN) if (!pilih || f.k === pilih) renang(f, dt);
  for (let i = RIAK.length - 1; i >= 0; i--) { const r = RIAK[i], p = Math.max(0, (t - r.t) / 1000); if (p >= 1) { r.c.remove(); RIAK.splice(i, 1); } else { r.c.setAttribute("r", (r.R * p).toFixed(2)); r.c.setAttribute("opacity", (1 - p).toFixed(2)); } }
  if (PAKAN) {
    const s = PAKAN.b.filter(p => !p.habis);
    if (t > PAKAN.lanjut && s.length) { const p = s[Math.floor(Math.random() * s.length)]; p.habis = true; p.e.style.opacity = 0; riak(PAKAN.k, p.x, p.y, .9); PAKAN.lanjut = t + 220; }
    if (!s.length) usaiMakan();
  }
  putaran = requestAnimationFrame(detak);
}
function mulaiDetak() { cancelAnimationFrame(putaran); if (!document.hidden && !DIAM) { akhirT = performance.now(); putaran = requestAnimationFrame(detak); } }
document.addEventListener("visibilitychange", mulaiDetak);
function beriMakan(k) {
  if (!k || PAKAN) return; const c = acak(k, Math.min(1.5, Math.sqrt(k.luas) * .2)), b = [];
  for (let i = 0; i < 18; i++) { const a = Math.random() * 6.28, r = Math.random() * 1.4, x = c[0] + Math.cos(a) * r, y = c[1] + Math.sin(a) * r; if (muat(k, x, y, .3)) b.push({ x, y, e: el("circle", { class: "pel", cx: x, cy: y, r: .13 }, N[k.id].fx) }); }
  PAKAN = { k, b, lanjut: performance.now() + 1200 }; IKAN.forEach(f => f.tuju = null); $("feed").disabled = true;
  if (DIAM) setTimeout(usaiMakan, 1500);
}
function usaiMakan() { if (!PAKAN) return; const b = PAKAN.b; PAKAN = null; IKAN.forEach(f => f.tuju = null); setTimeout(() => b.forEach(p => p.e.remove()), 350); $("feed").disabled = false; }

const nilai = k => k.kosong ? "Kosong" : mode === "pakan" ? angka(k.kini.sak) + " sak" : mode === "umur" ? k.umur + " hari" : jt(k.kini.biaya).replace("Rp ", "");
function tulisLabel() {
  if (!PETA || !PETA.length || !N[PETA[0].id]) return; const ppm = svg.clientWidth / VB[2]; LS = Math.max(1.5, 12.5 / ppm);
  PETA.forEach(k => {
    const t = N[k.id].lbl, kecil = k.box[2] * ppm < 95, s = Math.min(LS, k.box[2] / (kecil ? 4.1 : 5.3)); /* kolam kecil di layar: cukup hurufnya */ t.textContent = ""; t.setAttribute("y", (k.cy - .25 * s).toFixed(2)); t.setAttribute("stroke-width", (.2 * s).toFixed(2));
    el("tspan", { class: "nm", x: k.cx, "font-size": (s * (!kecil ? .95 : k.kode.length > 2 ? .85 : 1.2)).toFixed(2) }, t).textContent = kecil && k.kode.length < 3 ? k.kode : k.nama;
    el("tspan", { class: "vl", x: k.cx, dy: (1.3 * s).toFixed(2), "font-size": (s * 1.12).toFixed(2) }, t).textContent = nilai(k);
    N[k.id].air.setAttribute("aria-label", k.kosong ? k.nama + ", kosong" : `${k.nama}, ${angka(k.kini.sak)} sak, umur ${k.umur} hari, biaya ${jt(k.kini.biaya)}`);
  });
}
function gambar() {
  svg.innerHTML = ""; const d = el("defs", {}, svg);
  const tf = el("pattern", { id: "tuft", width: 7, height: 7, patternUnits: "userSpaceOnUse" }, d); el("path", { d: "M1 5.2 1.6 3.6M1.7 5.2 2.8 3.9M5 2.2 5.4 .8M5.6 2.2 6.4 1", style: "fill:none;stroke:var(--grass-d);stroke-width:.28;stroke-linecap:round" }, tf);
  const rg = el("radialGradient", { id: "dalam", cx: ".5", cy: ".45", r: ".75" }, d);
  [[0, "#fff", .16], [.55, "#fff", 0], [1, "#001a30", .32]].forEach(([o, c, a]) => el("stop", { offset: o, "stop-color": c, "stop-opacity": a }, rg));
  const [x, y, w, h] = EXT, luar = { x: x - 200, y: y - 200, width: w + 400, height: h + 400 };
  el("rect", { class: "grass", ...luar }, svg); el("rect", { ...luar, fill: "url(#tuft)" }, svg);
  const jalur = t => "M" + t.map(q => q.map(n => n.toFixed(2)).join(" ")).join("L"), rute = [];
  if (SKETSA) {
    const sungai = [], jalan = []; for (let v = y - 60; v <= y + h + 60; v += 2) sungai.push(lekuk(30.6 + 1.1 * Math.sin(v / 6), v)); for (let u = x - 60; u <= x + w + 60; u += 2) jalan.push(lekuk(u, 42.5));
    rute.push(...sungai, ...jalan); const ds = jalur(sungai), dj = jalur(jalan), g = el("g", { class: "alam" }, svg);
    el("path", { d: ds, class: "s1" }, g); el("path", { d: ds, class: "s2" }, g); el("path", { d: ds, class: "s3", transform: "translate(-.8 0)" }, g); el("path", { d: ds, class: "s3", transform: "translate(.8 1)", "stroke-dashoffset": 5 }, g);
    el("path", { d: dj, class: "j1" }, g); el("path", { d: dj, class: "j2" }, g);
    const [bx, by] = lekuk(30.9, 42.5), jb = el("g", { transform: `translate(${bx} ${by}) rotate(-10)` }, g); /* jembatan */
    el("rect", { x: -3.3, y: -1.7, width: 6.6, height: 3.4, rx: .3, class: "jb" }, jb); for (let i = -2.4; i < 3; i += 1.2) el("path", { d: `M${i} -1.7V1.7`, class: "jp" }, jb);
    const [px, py] = lekuk(DENAH_SEMENTARA.gudang[0], 44.5); el("path", { d: `M${px} ${py - 1.5}L${GUDANG.x} ${GUDANG.y}`, class: "j2" }, g);
  }
  if (!SKETSA) {
    const g = el("g", { class: "alam" }, svg);
    BENTUK.jalan.forEach(t => { const a = t[0], b = t[t.length - 1], n = t.length, ujung = (p, q) => [p[0] + (p[0] - q[0]) * 9, p[1] + (p[1] - q[1]) * 9], T = [ujung(a, t[1]), ...t, ujung(b, t[n - 2])]; rute.push(...T.flatMap((p, i) => T[i + 1] ? rapat([p, T[i + 1]]) : [])); el("path", { d: jalur(T), class: "j1" }, g); el("path", { d: jalur(T), class: "j2" }, g); });
    BENTUK.lain.forEach(l => { el("path", { d: jalur(l.titik) + "Z", class: "lain" }, g); const [a, b] = batas(l.titik, 0), [c, e] = batas(l.titik, 1); el("text", { class: "lain-t", x: (a + b) / 2, y: (c + e) / 2 + 1.3, "font-size": 3.8 }, g).textContent = l.nama === "?" ? "" : l.nama; });
  }
  /* pohon di sela kolam, letaknya acak tapi selalu sama */
  const poh = el("g", { class: "alam" }, svg), u = undian(5), P = [];
  for (let i = 0; i < 900 && P.length < 46; i++) {
    const r = .9 + u() * 1.7, a = x - 5 + u() * (w + 10), b = y - 5 + u() * (h + 10);
    if (Math.hypot(a - GUDANG.x, b - GUDANG.y - 1.5) < r + 6.5 || P.some(q => Math.hypot(a - q[0], b - q[1]) < (r + q[2]) * .8) || rute.some(q => Math.hypot(a - q[0], b - q[1]) < r + 2.2) || PETA.concat(SKETSA ? [] : BENTUK.lain).some(k => dalam(k.titik, a, b) || tepi(k.titik, a, b) < r + .9)) continue;
    P.push([a, b, r]);
  }
  P.sort((a, b) => a[1] - b[1]).forEach(([a, b, r]) => { el("ellipse", { cx: a + r * .28, cy: b + r * .4, rx: r * 1.05, ry: r * .95, fill: "rgb(0 0 0/.17)" }, poh); el("circle", { cx: a, cy: b, r, style: "fill:var(--tree-b)" }, poh); el("circle", { cx: a - r * .18, cy: b - r * .22, r: r * .72, style: "fill:var(--tree-a)" }, poh); });
  const lb = el("g", {}, svg), la = el("g", {}, svg), ll = el("g", { class: "lbls" }, svg);
  PETA.forEach((k, i) => {
    const D = "M" + k.titik.map(p => p.map(n => n.toFixed(3)).join(" ")).join("L") + "Z"; el("path", { d: D }, el("clipPath", { id: "c" + i }, d));
    const bk = el("g", { class: "bk" }, lb); el("path", { class: "shd", d: D, transform: "translate(.5 .7)" }, bk); el("path", { class: "bkd", d: D }, bk); el("path", { class: "bkl", d: D }, bk);
    const pg = el("g", { class: "pg" }, la), air = el("path", { class: "pond" + (k.telat ? " cek" : ""), d: D, style: `fill:${warna(k)}`, tabindex: 0, role: "button" }, pg);
    const fx = el("g", { class: "air", "clip-path": `url(#c${i})` }, pg); el("path", { d: D, fill: "url(#dalam)" }, fx);
    N[k.id] = { bk, pg, air, fx, lbl: el("text", { class: "lbl" }, ll) }; buatIkan(k, fx); if (k.kosong) IKAN.forEach(f => { if (f.k === k) f.g.style.display = "none"; });
    air.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); buka(k); } });
  });
  const { x: gx, y: gy } = GUDANG, g = el("g", { class: "gdg", tabindex: 0, role: "button", "aria-label": "Gudang pakan" }, svg);
  el("rect", { x: gx - 6, y: gy - 4, width: 12, height: 10, fill: "transparent" }, g); el("rect", { x: gx - 3.9, y: gy - 2.4, width: 9, height: 6, rx: .7, fill: "rgb(0 0 0/.2)" }, g);
  el("rect", { class: "gd-w", x: gx - 4.5, y: gy - 3, width: 9, height: 6, rx: .7 }, g); el("path", { class: "gd-r2", d: `M${gx} ${gy - 2.8}h4.3v5.6H${gx}z` }, g);
  el("text", { class: "gd-t", x: gx, y: gy + 5.2, "font-size": 1.9 }, g).textContent = "Gudang"; N.gudang = g;
  g.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); bukaGudang(); } });
}

/* ---------- ketuk, geser, cubit ---------- */
const jari = new Map(); let geser = false, g0 = null;
const potret = () => { const p = [...jari.values()], n = p.length; return { n, c: [jumlah(p, a => a[0]) / n, jumlah(p, a => a[1]) / n], d: n > 1 ? Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) : 0, vb: VB.slice() }; };
svg.addEventListener("click", e => {
  if (geser) { geser = false; return; }
  if (N.gudang && N.gudang.contains(e.target)) return bukaGudang();
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()), tol = 14 * VB[2] / svg.clientWidth;
  let b = null, bd = 1e9; PETA.forEach(k => { const d = dalam(k.titik, p.x, p.y) ? 0 : tepi(k.titik, p.x, p.y); if (d < bd) { bd = d; b = k; } });
  if (b && bd <= tol) { if (b !== pilih) buka(b); } else if (pilih) tutup();
});
function zoom(cx, cy, f, halus) {
  const r = svg.getBoundingClientRect(), fx = (cx - r.left) / r.width, fy = (cy - r.top) / r.height, w = VB[2] / f, h = VB[3] / f;
  VIEW = jepit([VB[0] + fx * VB[2] - fx * w, VB[1] + fy * VB[3] - fy * h, w, h]); if (halus) gerak(VIEW, 350, tulisLabel); else { pasang(VIEW); tulisLabel(); }
}
svg.addEventListener("pointerdown", e => { jari.set(e.pointerId, [e.clientX, e.clientY]); if (jari.size === 1) geser = false; g0 = potret(); });
svg.addEventListener("pointermove", e => {
  if (!jari.has(e.pointerId)) return; jari.set(e.pointerId, [e.clientX, e.clientY]); const s = potret(); if (s.n !== g0.n) { g0 = s; return; }
  if (!geser && (s.n > 1 || Math.hypot(s.c[0] - g0.c[0], s.c[1] - g0.c[1]) > 7)) { geser = true; try { svg.setPointerCapture(e.pointerId); } catch (_) {} }
  if (!geser || pilih) return; cancelAnimationFrame(kamera);
  const r = svg.getBoundingClientRect(), f = s.n > 1 && g0.d ? s.d / g0.d : 1, q = r.width / g0.vb[2], w = g0.vb[2] / f, h = g0.vb[3] / f, q1 = r.width / w;
  pasang(jepit([g0.vb[0] + (g0.c[0] - r.left) / q - (s.c[0] - r.left) / q1, g0.vb[1] + (g0.c[1] - r.top) / q - (s.c[1] - r.top) / q1, w, h]));
});
const angkat = e => { if (!jari.delete(e.pointerId)) return; if (jari.size) g0 = potret(); else if (geser && !pilih) { VIEW = VB.slice(); tulisLabel(); } };
["pointerup", "pointercancel"].forEach(n => svg.addEventListener(n, angkat));
svg.addEventListener("wheel", e => { if (!e.ctrlKey || pilih) return; e.preventDefault(); zoom(e.clientX, e.clientY, Math.exp(-e.deltaY * .004)); }, { passive: false });
const tengah = f => { const r = svg.getBoundingClientRect(); zoom(r.left + r.width / 2, r.top + r.height / 2, f, true); };
$("z-in").onclick = () => tengah(1.7); $("z-out").onclick = () => tengah(1 / 1.7); $("z-all").onclick = () => { VIEW = null; gerak(PENUH, 450, tulisLabel); };
$("feed").onclick = () => beriMakan(pilih);

/* ---------- panel ---------- */
function tandai() {
  PETA.forEach(k => { const n = N[k.id], s = k === pilih; n.air.classList.toggle("sel", s); n.pg.classList.toggle("on", s); n.bk.classList.toggle("on", s); });
  const diPeta = PETA.includes(pilih); svg.classList.toggle("zoomed", diPeta); $("back").hidden = !diPeta; $("feed").hidden = !diPeta || !!pilih.kosong; $("ctl").hidden = !!pilih;
}
function tampil(kepala, isi) {
  if (sheet.hidden) sheet.classList.remove("full");
  sheet.innerHTML = `<div class="top"><button class="grab" type="button" ><i></i><span class="naik">${ico("naik", 18)}Perbesar</span><span class="turun">${ico("turun", 18)}Perkecil</span></button>${kepala}</div>${isi}`;
  sheet.hidden = false; sheet.scrollTop = 0; document.body.classList.add("open");
}
const kepalaBiasa = (j, s) => `<div class="sh-head"><div class="t"><h2 id="sh-title">${j}</h2><p>${s}</p></div><button class="x" type="button" data-tutup aria-label="Tutup">×</button></div>`;
let baruTarik = false;
sheet.addEventListener("click", e => {
  if (baruTarik) { baruTarik = false; return; }
  const b = e.target.closest("button"); if (!b) return;
  if (b.classList.contains("grab")) sheet.classList.toggle("full"); else if ("tutup" in b.dataset) tutup(); else if (b.dataset.k) buka(KOLAM.find(k => k.id === b.dataset.k));
});
function lepas() { usaiMakan(); if (pilih) { pilih = null; tandai(); gerak(rumah(), 600, tulisLabel); } }
function tutup() { sheet.hidden = true; document.body.classList.remove("open"); lepas(); }
$("back").onclick = tutup; document.addEventListener("keydown", e => { if (e.key === "Escape" && !sheet.hidden) tutup(); });
/* tarik panel: atas = penuh, bawah = kecil lalu tutup */
let ty = 0, tx = 0, th = 0, tarik = 0, dariAtas = false;
sheet.addEventListener("touchstart", e => { ty = e.touches[0].clientY; tx = e.touches[0].clientX; th = sheet.offsetHeight; dariAtas = !!e.target.closest(".top"); tarik = e.touches.length > 1 ? -1 : 0; }, { passive: true });
sheet.addEventListener("touchmove", e => {
  if (tarik < 0) return; const dy = e.touches[0].clientY - ty, dx = e.touches[0].clientX - tx, penuh = sheet.classList.contains("full");
  if (!tarik) { if (Math.hypot(dx, dy) < 7) return; tarik = Math.abs(dy) > Math.abs(dx) && (dariAtas || (dy < 0 && !penuh) || (dy > 0 && sheet.scrollTop <= 0)) ? 1 : -1; if (tarik < 0) return; sheet.classList.add("drag"); }
  if (e.cancelable) e.preventDefault(); sheet.style.maxHeight = Math.max(80, Math.min(innerHeight * .92, th - dy)) + "px";
}, { passive: false });
const lepasTarik = e => { if (tarik > 0) { sheet.classList.remove("drag"); sheet.style.maxHeight = ""; const dy = e.changedTouches[0].clientY - ty, penuh = sheet.classList.contains("full"); if (dy < -35) sheet.classList.add("full"); else if (dy > 60) { if (penuh) sheet.classList.remove("full"); else tutup(); } } tarik = 0; };
["touchend", "touchcancel"].forEach(n => sheet.addEventListener(n, lepasTarik));

/* laptop: tarik kepala panel dengan mouse, atau gulir ke bawah untuk membesarkan dulu */
sheet.addEventListener("pointerdown", e => {
  baruTarik = false; if (e.pointerType !== "mouse" || e.button || !e.target.closest(".top")) return;
  const y0 = e.clientY, t0 = sheet.offsetHeight; let aktif = false;
  const gerakkan = m => { const dy = m.clientY - y0; if (!aktif && Math.abs(dy) < 6) return; aktif = true; m.preventDefault(); sheet.classList.add("drag"); sheet.style.maxHeight = Math.max(80, Math.min(innerHeight * .92, t0 - dy)) + "px"; };
  const selesai = m => {
    removeEventListener("pointermove", gerakkan); removeEventListener("pointerup", selesai); removeEventListener("pointercancel", selesai); if (!aktif) return;
    baruTarik = true; setTimeout(() => baruTarik = false, 0); sheet.classList.remove("drag"); sheet.style.maxHeight = "";
    const dy = m.clientY - y0; if (dy < -35) sheet.classList.add("full"); else if (dy > 60) { if (sheet.classList.contains("full")) sheet.classList.remove("full"); else tutup(); }
  };
  addEventListener("pointermove", gerakkan); addEventListener("pointerup", selesai); addEventListener("pointercancel", selesai);
});
sheet.addEventListener("wheel", e => { if (e.deltaY > 0 && !sheet.classList.contains("full") && sheet.scrollHeight > sheet.clientHeight) { e.preventDefault(); sheet.classList.add("full"); } }, { passive: false });

const WJ = { "LJA - 1": "#2f86d6", "LJA - 2": "#12897c", "LJA - 3": "#d98a0b", Onyx: "#8a5cd0" }, CAD = ["#c0507a", "#5f7d2e", "#7b8fa0"];
const warnaJenis = n => WJ[n] || CAD[H.stok.findIndex(s => s.nama === n) % CAD.length] || "#7b8fa0";
const barisJenis = s => s.jenis.map(j => `<div class="rw"><b><i style="background:${warnaJenis(j.nama)}"></i>${esc(j.nama)}</b><b>${rp(j.rp)}</b><small>${angka(j.sak)} sak · ${angka(j.kg)} kg</small></div>`).join("");
const barisPanen = s => s.panen.map(h => `<div class="rw"><b>${esc(h.category || "Panen")}</b><b>${rp(h.qtyKg * h.price)}</b><small>${tgl(h.date)} · ${angka(h.qtyKg)} kg × ${rp(h.price)}</small></div>`).join("") + barisLaba(s);
const laba = s => s.rpPanen - s.biaya;
const uang = n => (n < 0 ? "−" : "") + rp(Math.abs(n));
const barisLaba = s => `<div class="rw"><b>Uang masuk</b><b>${rp(s.rpPanen)}</b><small>${angka(s.kgPanen, 2)} kg</small></div><div class="rw tot"><b>${laba(s) < 0 ? "Rugi" : "Laba"}</b><b class="${laba(s) < 0 ? "min" : "plus"}">${uang(laba(s))}</b><small>Uang masuk dikurangi bibit, pakan, dan biaya panen${s.bibit.length ? "" : ". Bibit belum dicatat, jadi angka ini belum pas"}</small></div>`;
const tulisBibit = s => s.bibit.map(b => `<small>${b.qty ? angka(b.qty, 0) + " " + esc(satuanBibit(b)) : "Jumlah belum diisi"}${b.size ? ", ukuran " + esc(b.size) : ""}, ${tgl(b.date)}</small>`).join("");
function riwayat(s) {
  const m = {}; s.pakan.forEach(f => (m[f.date] = m[f.date] || []).push(f));
  const b = Object.keys(m).sort().reverse().map(d => `<div class="rw"><b>${tgl(d)}</b><b>${angka(jumlah(m[d], f => f.qtySak))} sak</b><small>${m[d].map(f => esc(f.type) + " " + angka(f.qtySak)).join(", ")}</small></div>`);
  return b.slice(0, 4).join("") + (b.length > 4 ? `<details><summary>Lihat ${b.length - 4} tanggal sebelumnya</summary>${b.slice(4).join("")}</details>` : "");
}
function buka(k, kabar) {
  if (!k) return; if (!pilih) VIEW = VIEW && VB.slice(); usaiMakan(); pilih = k; tandai(); const diPeta = PETA.includes(k); gerak(diPeta ? lihatKolam(k) : rumah());
  const r = stage.getBoundingClientRect(); scrollTo({ top: scrollY + r.top, behavior: DIAM ? "auto" : "smooth" }); if (diPeta) riak(k, k.cx, k.cy, 4);
  const i = KOLAM.indexOf(k), a = KOLAM[i - 1], z = KOLAM[i + 1], s = k.kini, tot = s.biaya || 1;
  const nb = (q, t, l) => `<button class="nb" type="button" ${q ? `data-k="${esc(q.id)}"` : "disabled"} aria-label="${l}">${t}</button>`;
  const bibit = tulisBibit(s);
  tampil(`<div class="sh-head">${nb(a, "‹", "Kolam sebelumnya")}<div class="t"><h2 id="sh-title">${esc(k.nama)}</h2><p>${k.kosong ? `Kosong sejak ${tgl(k.kosong)}` : `Siklus ${k.siklusKe}, mulai ${tgl(k.mulai)}`}</p></div>${nb(z, "›", "Kolam berikutnya")}<button class="x" type="button" data-tutup aria-label="Tutup">×</button></div>`,
    `<div class="hero"><div><span>${k.kosong ? "Umur saat habis" : "Umur"}</span><b>${k.umur} hari</b></div><div><span>Biaya siklus ${k.kosong ? k.siklusKe : "ini"}</span><b>${rp(s.biaya)}</b></div></div>
    ${kabar ? `<p class="kabar" role="status">${kabar}</p>` : ""}${k.kosong ? `<button type="button" class="utama" data-bibit="baru">${ico("sprout")}Mulai siklus baru</button>` : `<button type="button" class="utama" data-panen="${k.siklusKe}">${ico("fish")}${s.panen.length ? "Catat panen lagi" : "Catat panen"}</button>`}
    ${k.telat ? `<p class="warnb bad"><b>Tidak ada catatan pakan ${k.diam} hari.</b> Kalau kolam ini sudah dipanen, panennya belum dicatat.</p>` : ""}
    ${k.tanpaBibit ? `<div class="warnb"><b>Bibit belum dicatat.</b> Biaya di atas baru menghitung pakan.<button type="button" class="kedua" data-bibit="${k.siklusKe}">${ico("sprout")}Catat bibit</button></div>` : ""}
    ${s.tanpaNota ? `<p class="warnb"><b>${angka(s.tanpaNota)} sak tanpa nota.</b> Biayanya belum terhitung.</p>` : ""}
    <div class="tiles"><div class="tile"><span>Pakan masuk</span><b>${angka(s.sak)} sak</b><small>${angka(s.kg)} kg</small></div>
    <div class="tile"><span>Pakan terakhir</span><b>${k.akhir ? tgl(k.akhir) : "Belum ada"}</b><small>${k.akhir ? k.jeda + " hari lalu" : ""}</small></div></div>
    <h3>Rincian biaya</h3><div class="split"><i style="background:var(--young);width:${s.rpBibit / tot * 100}%"></i><i style="background:var(--pakan);width:${s.rpPakan / tot * 100}%"></i></div>
    <div class="rw"><b><i style="background:var(--young)"></i>Bibit</b><b>${s.bibit.length ? rp(s.rpBibit) : "Belum dicatat"}</b>${bibit}</div>${s.bibit.length ? `<button type="button" class="tautan" data-bibit="${k.siklusKe}">Tambah bibit</button>` : ""}
    <div class="rw"><b><i style="background:var(--pakan)"></i>Pakan</b><b>${rp(s.rpPakan)}</b></div>${s.rpBiayaPanen ? `<div class="rw"><b>Biaya panen</b><b>${rp(s.rpBiayaPanen)}</b></div>` : ""}
    <div class="rw tot"><b>Total</b><b>${rp(s.biaya)}</b></div>
    ${s.panen.length ? `<h3>Hasil panen</h3>${barisPanen(s)}` : ""}${k.kosong ? `<button type="button" class="kedua" data-panen="${k.siklusKe}">Tambah catatan panen</button><button type="button" class="kedua" data-isi>Batalkan kosong, ikannya masih ada</button>` : ""}
    <h3>Pakan per jenis</h3>${barisJenis(s) || '<p class="note">Belum ada pakan di siklus ini.</p>'}
    <h3>Catatan pakan</h3>${riwayat(s)}
    ${k.lama.map(l => `<h3>Siklus ${l.c} (sebelumnya)</h3>${l.panen.length ? barisPanen(l) : '<p class="warnb"><b>Panen siklus ini belum dicatat.</b></p>'}<button type="button" class="kedua" data-panen="${l.c}">${l.panen.length ? "Tambah" : "Catat"} panen siklus ${l.c}</button><div class="rw"><b>Bibit</b><b>${l.bibit.length ? rp(l.rpBibit) : "Belum dicatat"}</b>${tulisBibit(l)}</div>${l.bibit.length ? "" : `<button type="button" class="kedua" data-bibit="${l.c}">Catat bibit siklus ${l.c}</button>`}<div class="rw"><b>Pakan</b><b>${rp(l.rpPakan)}</b><small>${angka(l.sak)} sak · ${angka(l.kg)} kg</small></div>${l.rpBiayaPanen ? `<div class="rw"><b>Biaya panen</b><b>${rp(l.rpBiayaPanen)}</b></div>` : ""}<div class="rw tot"><b>Total biaya</b><b>${rp(l.biaya)}</b></div>`).join("")}`);
}
function bukaGudang(kabar) {
  lepas(); const st = H.stok.filter(s => s.dipakai);
  tampil(kepalaBiasa("Gudang pakan", "Sisa menurut nota dikurangi pakan keluar"),
    `${kabar ? `<p class="kabar" role="status">${kabar}</p>` : ""}<button type="button" class="utama" data-belanja>${ico("plus")}Catat belanja</button>` + st.map(s => `<div class="rw"><b><i style="background:${warnaJenis(s.nama)}"></i>${esc(s.nama)}</b><b>${angka(s.sisa)} sak</b><small>${s.sisa <= 0 ? "Habis" : s.cukup === null ? "Tidak dipakai 14 hari terakhir" : `Cukup sekitar ${angka(s.cukup, 0)} hari`}${s.nilai ? " · " + rp(s.nilai) : ""}${s.fisik != null && s.fisik !== s.sisa ? `<br>Hitungan fisik ${angka(s.fisik)} sak, selisih ${angka(Math.abs(s.fisik - s.sisa))}` : ""}</small></div>`).join("") +
    `<div class="rw tot"><b>Nilai stok</b><b>${rp(jumlah(st, s => s.nilai))}</b></div><p class="note">Perkiraan hari dihitung dari rata-rata pemakaian 14 hari terakhir.</p><h3>Belanja terakhir</h3>` +
    notaUrut().slice(0, 6).map(n => `<div class="rw"><b>${esc(n.type)}</b><b>${rp(n.qtySak * n.price)}</b><small>${tgl(n.date)} · ${angka(n.qtySak, 2)} sak × ${rp(n.price)}</small></div>`).join(""));
}
const notaUrut = () => H.D.purchases.slice().sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : (b.createdAt || 0) - (a.createdAt || 0));

/* ---------- catat belanja ---------- */
let F = null, sibuk = false;
const kini = () => { const t = teksTgl(new Date()); return t > H.hariIni ? t : H.hariIni; };
function bukaBelanja() {
  lepas(); F = F || isianBaru();
  tampil(kepalaBiasa("Catat belanja", "Satu catatan untuk satu jenis pakan"), '<form id="fb" class="form" novalidate></form>'); sheet.classList.add("full"); isiForm();
  $("fb").onsubmit = simpan;
}
function isiForm() {
  const tb = (n, v, t, on) => `<button type="button" data-f="${n}" data-v="${esc(v)}" aria-pressed="${on}">${esc(t)}</button>`;
  $("fb").innerHTML = `<h3>Tanggal beli</h3><div class="pil tiga">${["Hari ini", "Kemarin", "Tanggal lain"].map((t, i) => tb("hari", i, t, F.hari === i)).join("")}</div>
    ${F.hari === 2 ? `<input class="isi" id="b-tgl" type="date" max="${kini()}" value="${esc(F.tanggal)}" aria-label="Tanggal beli">` : ""}
    <h3>Jenis pakan</h3><div class="pil">${H.stok.map(s => tb("jenis", s.nama, s.nama, F.jenis === s.nama)).join("")}</div>
    <h3><label for="b-sak">Jumlah sak</label></h3><div class="hit"><button type="button" data-f="kurang" aria-label="Kurangi satu sak">−</button><input class="isi" id="b-sak" inputmode="decimal" autocomplete="off" maxlength="8" placeholder="0" value="${esc(F.sak)}"><button type="button" data-f="tambah" aria-label="Tambah satu sak">+</button></div>
    <h3>Harga</h3><div class="pil dua">${tb("cara", "sak", "Harga per sak", F.cara === "sak")}${tb("cara", "total", "Total belanja", F.cara === "total")}</div>
    <div class="isi rpi"><span>Rp</span><input id="b-uang" inputmode="numeric" autocomplete="off" maxlength="15" placeholder="0" value="${esc(F.uang)}" aria-label="${F.cara === "sak" ? "Harga per sak" : "Total belanja"}"></div><div id="b-lama"></div>
    <h3><label for="b-ket">Beli di mana (boleh kosong)</label></h3><input class="isi" id="b-ket" maxlength="100" autocomplete="off" value="${esc(F.ket)}">
    <div class="ring" id="b-ring"></div><p class="salah" id="b-salah" role="alert"></p>
    <button class="utama" type="submit">Simpan belanja</button>`;
  ringkas();
}
function ringkas() {
  const o = periksaBelanja(F, kini()), l = F.jenis && notaUrut().find(n => n.type === F.jenis), s = H.stok.find(x => x.nama === F.jenis), beda = l && o.harga ? Math.round(o.harga - l.price) : 0;
  $("b-lama").innerHTML = l ? `<p class="note">Harga terakhir ${rp(l.price)} per sak, ${tgl(l.date)}.${beda ? ` Sekarang <b>${beda > 0 ? "naik" : "turun"} ${rp(Math.abs(beda))}</b>.` : ""}</p>` : F.jenis ? '<p class="note">Belum pernah dibeli, jadi belum ada harga pembanding.</p>' : "";
  $("b-ring").innerHTML = `<div class="rw"><b>${F.cara === "sak" ? "Total belanja" : "Harga per sak"}</b><b>${o.sak && o.harga ? rp(F.cara === "sak" ? o.total : o.harga) : "–"}</b></div>` + (s ? `<div class="rw"><b>Stok ${esc(s.nama)}</b><b>${angka(s.sisa, 2)}${o.sak > 0 ? " → " + angka(s.sisa + o.sak, 2) : ""} sak</b></div>` : "");
  $("b-salah").textContent = "";
}
/* titik ribuan sambil mengetik, kursor tetap di tempatnya */
function titikRibuan(t) {
  let c = t.value.slice(t.selectionStart).replace(/\D/g, "").length; const n = bacaRp(t.value); t.value = n ? angka(n, 0) : "";
  let i = t.value.length; while (i > 0 && c > 0) if (/\d/.test(t.value[--i])) c--; t.setSelectionRange(i, i);
}
sheet.addEventListener("input", e => {
  const t = e.target; if (!F) return;
  if (t.id === "b-uang") { titikRibuan(t); F.uang = t.value;
  } else if (t.id === "b-sak") F.sak = t.value; else if (t.id === "b-tgl") F.tanggal = t.value; else if (t.id === "b-ket") F.ket = t.value; else return;
  ringkas();
});
sheet.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return; if ("belanja" in b.dataset) return bukaBelanja();
  const n = b.dataset.f, v = b.dataset.v; if (!n) return;
  if (n === "tambah" || n === "kurang") { const j = Math.max(0, bacaSak(F.sak) + (n === "tambah" ? 1 : -1)); F.sak = $("b-sak").value = j ? String(j).replace(".", ",") : ""; return ringkas(); }
  if (n === "cara" && v !== F.cara) F.uang = ""; F[n] = n === "hari" ? +v : v; isiForm();
  const f = [...$("fb").querySelectorAll("[data-v]")].find(x => x.dataset.f === n && x.dataset.v === v); if (f) f.focus({ preventScroll: true });
});
async function simpan(e) {
  e.preventDefault(); if (sibuk) return; const o = periksaBelanja(F, kini());
  if (o.salah) { $("b-salah").textContent = o.salah[0]; const x = o.salah[1] && $(o.salah[1]); if (x) x.focus(); return; }
  sibuk = true; const tb = $("fb").querySelector("[type=submit]"); tb.disabled = true;
  try {
    const h = await simpanBelanja(o.nota); F = null; segarkan(h.data);
    bukaGudang(`<b>${angka(o.sak, 2)} sak ${esc(o.nota.type)} ditambahkan.</b> Sudah tersimpan.`); sheet.scrollTop = 0;
  } catch (x) { tb.disabled = false; $("b-salah").textContent = "Belum tersimpan. " + x.message; } finally { sibuk = false; }
}
/* ---------- catat panen ---------- */
let P = null;
function bukaPanen(k, c) {
  if (!P || P.pondId !== k.id || P.cycle !== c) P = panenBaru(H.D, k.id, c, c !== k.siklusKe || !!k.kosong);
  tampil(kepalaBiasa("Catat panen", `${esc(k.nama)}, siklus ${c}${c !== k.siklusKe ? " (sebelumnya)" : ""}`), '<form id="fp" class="form" novalidate></form>'); sheet.classList.add("full"); isiPanen(); $("fp").onsubmit = simpanP;
}
function isiPanen() {
  const rpi = (id, n, c, v, l) => `<div class="isi rpi"><span>Rp</span><input id="${id}" data-p="${n}" data-c="${esc(c)}" inputmode="numeric" autocomplete="off" maxlength="15" placeholder="0" value="${esc(v || "")}" aria-label="${esc(l)}"></div>`;
  $("fp").innerHTML = `<h3>Tanggal panen</h3><div class="pil tiga">${["Hari ini", "Kemarin", "Tanggal lain"].map((t, i) => `<button type="button" data-ph="${i}" aria-pressed="${P.hari === i}">${t}</button>`).join("")}</div>
    ${P.hari === 2 ? `<input class="isi" id="p-tgl" type="date" max="${kini()}" value="${esc(P.tanggal)}" aria-label="Tanggal panen">` : ""}
    <h3>Hasil panen</h3><p class="note">Isi yang ada saja, sisanya biarkan kosong.</p>
    <div class="kt kth"><span></span><span>Berat</span><span>Harga per kg</span></div>
    ${KATEGORI(H.D).map((c, i) => `<div class="kt"><b>${esc(c)}</b><div class="isi rpi"><input id="p-kg${i}" data-p="kg" data-c="${esc(c)}" inputmode="decimal" autocomplete="off" maxlength="10" placeholder="0" value="${esc(P.kg[c] || "")}" aria-label="Berat ${esc(c)}"><span>kg</span></div>${rpi("p-hg" + i, "harga", c, P.harga[c], "Harga " + c + " per kg")}</div>`).join("")}
    <h3>Biaya panen (boleh kosong)</h3>${JENIS_BIAYA(H.D).map((l, i) => `<div class="kt dua"><b>${esc(l)}</b>${rpi("p-by" + i, "biaya", l, P.biaya[l], "Biaya " + l)}</div>`).join("")}
    <h3><label for="p-ket">Catatan (boleh kosong)</label></h3><input class="isi" id="p-ket" maxlength="100" autocomplete="off" value="${esc(P.ket)}">
    ${P.lama ? "" : `<h3>Setelah panen ini</h3><div class="pil dua">${[["sisa", "Masih ada ikan"], ["kosong", "Kolam kosong"]].map(([v, t], i) => `<button type="button"${i ? "" : ' id="p-sisa"'} data-sisa="${v}" aria-pressed="${P.sisa === v}">${t}</button>`).join("")}</div>`}
    <div class="ring" id="p-ring"></div><p class="salah" id="p-salah" role="alert"></p>
    <button class="utama" type="submit">Simpan panen</button><button class="kedua" type="button" data-batal>Kembali ke kolam</button>`;
  ringkasPanen();
}
const siklusP = () => { const k = KOLAM.find(x => x.id === P.pondId); return [k, k.siklusKe === P.cycle ? k.kini : k.lama.find(s => s.c === P.cycle)]; };
function ringkasPanen() {
  const o = periksaPanen(P, H.D, kini()), s = siklusP()[1], l = laba(s) + o.masuk - o.biaya, b = (t, v, x = "", y = "") => `<div class="rw ${x}"><b>${t}</b><b class="${y}">${v}</b></div>`;
  $("p-ring").innerHTML = b("Total berat", angka(o.kg, 2) + " kg") + b("Uang masuk", rp(o.masuk)) + (o.biaya ? b("Biaya panen", "−" + rp(o.biaya)) : "") + (s.rpPanen ? b("Panen sebelumnya", rp(s.rpPanen)) : "") +
    b("Bibit dan pakan", "−" + rp(s.rpBibit + s.rpPakan)) + (o.kg ? b(l < 0 ? "Rugi siklus ini" : "Laba siklus ini", uang(l), "tot", l < 0 ? "min" : "plus") : "") + (s.bibit.length ? "" : '<p class="note">Bibit siklus ini belum dicatat, jadi labanya belum pas.</p>');
  $("p-salah").textContent = "";
}
sheet.addEventListener("input", e => {
  const t = e.target; if (!P || !t.closest("#fp")) return;
  if (t.id === "p-tgl") P.tanggal = t.value; else if (t.id === "p-ket") P.ket = t.value; else { if (t.dataset.p !== "kg") titikRibuan(t); P[t.dataset.p][t.dataset.c] = t.value; } ringkasPanen();
});
sheet.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.sisa) { P.sisa = b.dataset.sisa; b.parentNode.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); return ringkasPanen(); }
  if (b.dataset.panen) bukaPanen(pilih, +b.dataset.panen); else if ("batal" in b.dataset) buka(KOLAM.find(k => k.id === P.pondId));
  else if (b.dataset.ph) { P.hari = +b.dataset.ph; isiPanen(); $("fp").querySelector(`[data-ph="${P.hari}"]`).focus({ preventScroll: true }); }
});
async function simpanP(e) {
  e.preventDefault(); if (sibuk) return; const o = periksaPanen(P, H.D, kini()), n = o.panen;
  if (o.salah) { $("p-salah").textContent = o.salah[0]; const x = $(o.salah[1]); if (x) x.focus(); return; }
  sibuk = true; const tb = $("fp").querySelector("[type=submit]"), k = siklusP()[0]; tb.disabled = true;
  try {
    const h = await simpanPanen(n);
    P = null; segarkan(h.data); buka(k, `<b>Panen ${angka(o.kg, 2)} kg, ${rp(o.masuk)}, dicatat di siklus ${n.cycle}.</b> ${n.kosong ? "Kolam sekarang kosong. " : ""}Sudah tersimpan.`);
  } catch (x) { tb.disabled = false; $("p-salah").textContent = "Belum tersimpan. " + x.message; } finally { sibuk = false; }
}
/* hitung ulang dengan data terbaru dari Sheet, bentuk kolam di peta dipertahankan */
let diambil = Date.now();
function segarkan(data) {
  H = hitung(data); diambil = Date.now();
  /* kolam ditambah atau dihapus di tempat lain: gambar ulang seluruh peta */
  if (H.kolam.map(k => k.id).sort().join() !== KOLAM.map(k => k.id).sort().join()) return location.reload();
  H.kolam.forEach(b => Object.assign(KOLAM.find(k => k.id === b.id), b)); angkaAtas(); tulisLabel(); perluDicek(); daftar();
  PETA.forEach(k => { N[k.id].air.classList.toggle("cek", k.telat); N[k.id].air.style.fill = warna(k); });
  aliran();
  IKAN.forEach(f => { f.L = (.9 + 1.6 * matang(f.k)) * f.beda; f.g.style.display = f.k.kosong ? "none" : ""; });
}
function angkaAtas() {
  const isi = KOLAM.filter(k => !k.kosong), n = KOLAM.length - isi.length; $("s-pakan").textContent = angka(jumlah(isi, k => k.kini.sak)) + " sak"; $("s-biaya").textContent = jt(jumlah(isi, k => k.kini.biaya));
  $("sub").textContent = `${PETA.length} kolam${KOLAM.filter(k => !PETA.includes(k)).map(k => " dan " + k.nama).join("")}${n ? `, ${n} kosong` : ""} · data ${tgl(H.hariIni)} pukul ${new Date().toTimeString().slice(0, 5).replace(":", ".")}`;
}

/* ---------- catat bibit ---------- */
let I = null;
function bukaBibit(k, c, baru) {
  const lama = c < k.siklusKe, s = lama ? k.lama.find(x => x.c === c) : k.kini;
  if (!I || I.pondId !== k.id || I.cycle !== c) I = bibitBaru(k.id, c, baru, !baru && !lama && !s.bibit.length ? k.mulai : "");
  tampil(kepalaBiasa(baru ? "Mulai siklus baru" : "Catat bibit", `${esc(k.nama)}, siklus ${c}${lama ? " (sebelumnya)" : ""}`), '<form id="fi" class="form" novalidate></form>'); sheet.classList.add("full"); isiBibit(); $("fi").onsubmit = simpanI;
}
function isiBibit() {
  const tb = (n, v, t) => `<button type="button" data-i-${n}="${v}" aria-pressed="${String(I[n]) === String(v)}">${t}</button>`, hr = I.mulai ? [[3, "Awal siklus, " + tgl(I.mulai)], [2, "Tanggal lain"]] : [[0, "Hari ini"], [1, "Kemarin"], [2, "Tanggal lain"]];
  $("fi").innerHTML = `<h3>Tanggal tebar</h3><div class="pil ${I.mulai ? "dua" : "tiga"}">${hr.map(([v, t]) => tb("hari", v, t)).join("")}</div>
    ${I.hari === 2 ? `<input class="isi" id="i-tgl" type="date" max="${kini()}" value="${esc(I.tanggal)}" aria-label="Tanggal tebar">` : ""}
    <h3><label for="i-uang">Total harga bibit</label></h3><div class="isi rpi"><span>Rp</span><input id="i-uang" inputmode="numeric" autocomplete="off" maxlength="15" placeholder="0" value="${esc(I.uang)}"></div>
    <h3>Jumlah bibit</h3><div class="pil dua">${tb("satuan", "gelas", "Gelas")}${tb("satuan", "ekor", "Ekor")}</div>
    <div class="isi rpi atas"><input id="i-jml" inputmode="numeric" autocomplete="off" maxlength="9" placeholder="0" value="${esc(I.jumlah)}" aria-label="Jumlah bibit"><span>${I.satuan}</span></div><p class="note">Kalau jumlahnya lupa, kosongkan saja. Yang wajib hanya harganya.</p>
    <h3><label for="i-uk">Ukuran bibit (boleh kosong)</label></h3><input class="isi" id="i-uk" maxlength="20" autocomplete="off" placeholder="Contoh: 46" value="${esc(I.ukuran)}">
    <h3><label for="i-ket">Catatan (boleh kosong)</label></h3><input class="isi" id="i-ket" maxlength="100" autocomplete="off" value="${esc(I.ket)}">
    <div class="ring" id="i-ring"></div><p class="salah" id="i-salah" role="alert"></p>
    <button class="utama" type="submit">${I.siklusBaru ? "Mulai siklus " + I.cycle : "Simpan bibit"}</button><button class="kedua" type="button" data-kembali>Kembali ke kolam</button>`;
  ringkasBibit();
}
function ringkasBibit() {
  const k = KOLAM.find(x => x.id === I.pondId), s = I.siklusBaru ? null : I.cycle === k.siklusKe ? k.kini : k.lama.find(x => x.c === I.cycle), o = periksaBibit(I, kini(), k.kosong), b = (t, v) => `<div class="rw"><b>${t}</b><b>${v}</b></div>`;
  $("i-ring").innerHTML = b("Harga per " + I.satuan, o.qty > 0 && o.cost ? rp(o.cost / o.qty) : "–") + (s ? b(`Biaya siklus ${I.cycle}`, rp(s.biaya) + (o.cost ? " → " + rp(s.biaya + o.cost) : "")) : ""); $("i-salah").textContent = "";
}
sheet.addEventListener("input", e => {
  const t = e.target; if (!I || !t.closest("#fi")) return; const n = { "i-tgl": "tanggal", "i-uang": "uang", "i-jml": "jumlah", "i-uk": "ukuran", "i-ket": "ket" }[t.id];
  if (n === "uang" || n === "jumlah") titikRibuan(t); I[n] = t.value; ringkasBibit();
});
sheet.addEventListener("click", async e => {
  const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
  if (d.bibit) bukaBibit(pilih, d.bibit === "baru" ? pilih.siklusKe + 1 : +d.bibit, d.bibit === "baru");
  else if ("kembali" in d) buka(KOLAM.find(k => k.id === I.pondId));
  else if (d.iHari || d.iSatuan) { const n = d.iHari ? "hari" : "satuan", v = d.iHari || d.iSatuan; I[n] = d.iHari ? +v : v; isiBibit(); $("fi").querySelector(`[data-i-${n}="${v}"]`).focus({ preventScroll: true }); }
  else if ("isi" in d && !sibuk) { const k = pilih; sibuk = true; try { const h = await batalKosong(k.id); segarkan(h.data); buka(k, "<b>Kolam tidak jadi kosong.</b> Siklusnya berjalan lagi."); } catch (x) { buka(k, "<b>Belum tersimpan.</b> " + esc(x.message)); } finally { sibuk = false; } }
});
async function simpanI(e) {
  e.preventDefault(); if (sibuk) return; const k = KOLAM.find(x => x.id === I.pondId), o = periksaBibit(I, kini(), k.kosong), n = o.bibit;
  if (o.salah) { $("i-salah").textContent = o.salah[0]; const x = $(o.salah[1]); if (x) x.focus(); return; }
  sibuk = true; const tb = $("fi").querySelector("[type=submit]"); tb.disabled = true;
  try {
    const h = await simpanBibit(n), { siklusBaru } = n; I = null; segarkan(h.data); buka(k, `<b>${siklusBaru ? `Siklus ${n.cycle} dimulai, bibit` : "Bibit"} ${rp(n.cost)} dicatat.</b> Sudah tersimpan.`);
  } catch (x) { tb.disabled = false; $("i-salah").textContent = "Belum tersimpan. " + x.message; } finally { sibuk = false; }
}
function bukaDaftar(j, s, ks) { lepas(); tampil(kepalaBiasa(j, s), `<div class="pills">${ks.map(k => `<button type="button" data-k="${esc(k.id)}">${esc(k.nama)}</button>`).join("")}</div>`); }

/* ---------- bagian bawah ---------- */
/* ---------- permintaan perubahan dari pekerja ---------- */
const barisPakan = c => `${esc(c.type)}, ${angka(c.qtySak, 2)} sak, ${tgl(c.date)}`;
function bukaPermintaan(kabar) {
  const R = H.D.requests || []; lepas();
  tampil(kepalaBiasa("Permintaan pekerja", R.length ? "Catatan baru berubah setelah disetujui" : "Tidak ada yang menunggu"), (kabar ? `<p class="kabar" role="status">${kabar}</p>` : "") + R.map(r => `<div class="ring minta"><b>${esc((KOLAM.find(k => k.id === r.pondId) || { nama: "Kolam dihapus" }).nama)}</b><p class="note">Dari ${esc(r.requestedByName)}</p>
    <p>${barisPakan(r.original)}</p><p><b>${r.action === "delete" ? "Minta dihapus" : "Minta diganti: " + barisPakan(r.proposed)}</b></p>
    <button type="button" class="utama" data-putus="1" data-id="${esc(r.id)}">Setujui</button><button type="button" class="kedua" data-putus="0" data-id="${esc(r.id)}">Tolak</button></div>`).join("") + '<p class="salah" id="m-salah" role="alert"></p>');
}
sheet.addEventListener("click", async e => {
  const b = e.target.closest("[data-putus]"); if (!b || sibuk) return; sibuk = true;
  const semua = sheet.querySelectorAll("[data-putus]"), ya = b.dataset.putus === "1"; semua.forEach(x => x.disabled = true); b.textContent = "Menyimpan…";
  try { const h = await putuskan(b.dataset.id, ya); segarkan(h.data); bukaPermintaan(ya ? "<b>Disetujui.</b> Catatannya sudah berubah." : "<b>Ditolak.</b> Catatannya tetap seperti semula."); }
  catch (x) { semua.forEach(y => y.disabled = false); b.textContent = ya ? "Setujui" : "Tolak"; $("m-salah").textContent = "Belum tersimpan. " + x.message; } finally { sibuk = false; }
});
function perluDicek() {
  const L = [], minta = (H.D.requests || []).length, nm = ks => ks.map(k => k.nama.replace("Kolam ", "")).join(", ");
  if (minta) L.push(["bad", "alert", `${minta} permintaan dari pekerja`, "Minta catatan pakannya diperbaiki", () => bukaPermintaan()]);
  PETA.filter(k => k.telat).forEach(k => L.push(["bad", "clock", `${k.nama}: ${k.diam} hari tanpa catatan pakan`, `Terakhir ${tgl(k.akhir)}. Sudah dipanen?`, () => buka(k)]));
  H.stok.filter(s => s.rata > 0 && s.status !== "Aman").forEach(s => L.push([s.status === "Perhatian" ? "" : "bad", "sack", `${s.nama} sisa ${angka(s.sisa)} sak`, s.sisa > 0 ? `Cukup sekitar ${angka(s.cukup, 0)} hari` : "Stok habis", () => bukaGudang()]));
  const p = PETA.filter(k => k.panenHilang.length), b = PETA.filter(k => k.tanpaBibit);
  if (p.length) L.push(["", "fish", `Panen siklus lama belum dicatat`, `${p.length} kolam: ${nm(p)}`, () => bukaDaftar("Panen belum dicatat", "Sudah masuk siklus baru, tapi panen siklus lamanya kosong", p)]);
  if (b.length) L.push(["", "sprout", `Bibit belum dicatat`, `${b.length} kolam: ${nm(b)}`, () => bukaDaftar("Bibit belum dicatat", "Biaya kolam ini baru menghitung pakan", b)]);
  $("s-cek").textContent = L.length + " hal"; $("cek").hidden = !L.length;
  $("cards").innerHTML = L.map((a, i) => `<button type="button" class="ac ${a[0]}" data-i="${i}"><span class="ic">${ico(a[1], 22)}</span><div><b>${esc(a[2])}</b><span>${esc(a[3])}</span></div>${ico("chev", 16)}</button>`).join("");
  $("cards").onclick = e => { const c = e.target.closest(".ac"); if (c) L[+c.dataset.i][4](); };
}
function daftar() {
  const f = k => k.kosong ? -1 : ({ pakan: k => k.kini.sak, umur: k => k.umur, biaya: k => k.kini.biaya })[mode](k), on = m => mode === m ? ' class="on"' : "";
  $("ls-sub").textContent = `Urut ${mode} terbanyak`.replace("umur terbanyak", "umur tertua").replace("biaya terbanyak", "biaya terbesar");
  $("list").innerHTML = `<div class="lr hd"><i></i><span>Kolam</span><span>Bibit<small>Rp</small></span><span>Umur<small>hari</small></span><span>Pakan<small>sak</small></span><span>Biaya<small>total, Rp</small></span></div>` + KOLAM.slice().sort((a, b) => f(b) - f(a)).map(k => `<button type="button" class="lr" data-k="${esc(k.id)}"><i style="background:${warna(k)}"></i><span${k.telat ? ' class="t"' : ""}>${esc(k.nama)}</span>${k.kosong ? '<span class="ks">Kosong</span>' : `${k.tanpaBibit ? '<span class="bl" aria-label="Bibit belum dicatat">–</span>' : `<span>${jt(k.kini.rpBibit).replace("Rp ", "")}</span>`}<span${on("umur")}>${k.umur}</span><span${on("pakan")}>${angka(k.kini.sak)}</span><span${on("biaya")}>${jt(k.kini.biaya).replace("Rp ", "")}</span>`}</button>`).join("") + (KOLAM.some(k => k.tanpaBibit && !k.kosong) ? '<p class="lk"><b>–</b> bibit belum dicatat, jadi totalnya baru pakan.</p>' : "");
}
$("list").onclick = e => { const b = e.target.closest("[data-k]"); if (b) buka(KOLAM.find(k => k.id === b.dataset.k)); };
$("seg").onclick = e => { const b = e.target.closest("button"); if (!b) return; mode = b.dataset.m; const bs = [...$("seg").querySelectorAll("button")]; $("seg").style.setProperty("--i", bs.indexOf(b)); bs.forEach(x => x.setAttribute("aria-pressed", x === b)); tulisLabel(); daftar(); };
$("btn-gudang").onclick = () => bukaGudang(); $("btn-cek").onclick = () => $("cek").scrollIntoView({ behavior: DIAM ? "auto" : "smooth" });

/* aliran pakan, semua siklus, menurut tanggal catatan */
let periode = 30, sorot = null;
function bagiLebar(a, W, jr, mn) { const av = W - jr * (a.length - 1), g = f => jumlah(a, x => Math.max(mn, x[1] * f)); let lo = 0, hi = av; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; g(m) > av ? hi = m : lo = m; } let x = 0; return a.map(([k, v]) => { const w = Math.max(mn, v * lo), o = { k, v, x, w }; x += w + jr; return o; }); }
function aliran() {
  const dari = periode ? geserHari(H.hariIni, 1 - periode) : "", m = {}, pk = {};
  H.D.feeds.forEach(f => { if (f.date < dari) return; (m[f.type] = m[f.type] || {})[f.pondId] = (m[f.type][f.pondId] || 0) + f.qtySak; pk[f.pondId] = (pk[f.pondId] || 0) + f.qtySak; });
  if (sorot && !m[sorot]) sorot = null;
  const jn = Object.keys(m).map(t => [t, jumlah(Object.values(m[t]), v => v)]).sort((a, b) => b[1] - a[1]), kl = Object.entries(pk).sort((a, b) => b[1] - a[1]), total = jumlah(jn, j => j[1]);
  $("ptabs").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", +b.dataset.p === periode)); $("fl-sub").textContent = total ? `${angka(total)} sak` : "";
  if (!total) { $("fl").innerHTML = $("fchips").innerHTML = ""; $("fl-sum").textContent = "Belum ada catatan pakan di periode ini."; return; }
  const nama = id => (KOLAM.find(k => k.id === id) || { nama: "Kolam dihapus", kode: "?" }), W = Math.max(260, $("fl").clientWidth), T = 270, nh = 15, by = T - 44, ym = (nh + by) / 2;
  const J = bagiLebar(jn, W, 6, 14), K = bagiLebar(kl, W, 3, 8), pj = {}; let garis = "", simpul = "";
  K.forEach(n => pj[n.k] = { n, c: 0 });
  J.forEach(t => { let c = 0; kl.forEach(([id]) => { const v = m[t.k][id]; if (!v) return; const p = pj[id], sw = t.w * v / t.v, tw = p.n.w * v / p.n.v, a = t.x + c, b = p.n.x + p.c; c += sw; p.c += tw;
    garis += `<path d="M${a} ${nh}C${a} ${ym} ${b} ${ym} ${b} ${by}L${b + tw} ${by}C${b + tw} ${ym} ${a + sw} ${ym} ${a + sw} ${nh}Z" fill="${warnaJenis(t.k)}" opacity="${sorot ? sorot === t.k ? .85 : .08 : .55}"><title>${esc(t.k)} ke ${esc(nama(id).nama)}: ${angka(v)} sak</title></path>`; }); });
  J.forEach(n => simpul += `<g class="nd" data-t="${esc(n.k)}" opacity="${sorot && sorot !== n.k ? .3 : 1}"><rect x="${n.x}" width="${n.w}" height="${nh}" rx="4" fill="${warnaJenis(n.k)}"/>${n.w > 52 ? `<text class="tt" x="${n.x + n.w / 2}" y="11.5" font-size="11" text-anchor="middle">${esc(n.k)}</text>` : ""}</g>`);
  K.forEach((n, i) => { const k = nama(n.k); simpul += `<g class="nd" data-k="${esc(n.k)}" opacity="${sorot && !m[sorot][n.k] ? .3 : 1}"><rect x="${n.x}" y="${by}" width="${n.w}" height="${nh}" rx="3" fill="var(--bar2)"/><text x="${n.x + n.w / 2}" y="${by + nh + 13 + i % 2 * 13}" font-size="12" text-anchor="middle">${esc(k.kode)}</text><rect x="${n.x - 1.5}" y="${by}" width="${n.w + 3}" height="44" fill="transparent"/></g>`; });
  $("fl").innerHTML = `<svg viewBox="0 0 ${W} ${T}" role="img" aria-label="Aliran jenis pakan ke kolam">${garis}${simpul}</svg>`;
  $("fchips").innerHTML = jn.map(([t, v]) => `<button type="button" class="fc" data-t="${esc(t)}" aria-pressed="${sorot === t}"><i style="background:${warnaJenis(t)}"></i>${esc(t)} <b>${angka(v)} sak</b></button>`).join("");
  const s = sorot || jn[0][0], u = Object.entries(m[s]).sort((a, b) => b[1] - a[1]);
  $("fl-sum").innerHTML = `<b>${esc(s)}</b> ${sorot ? "masuk ke " + u.length + " kolam" : "paling banyak dipakai, " + angka(jn[0][1]) + " sak"}. Terbanyak ke <b>${esc(nama(u[0][0]).nama)}</b>, ${angka(u[0][1])} sak.`;
}
$("ptabs").onclick = e => { const b = e.target.closest("button"); if (b) { periode = +b.dataset.p; aliran(); } };
const klikAlir = e => { const t = e.target.closest("[data-t]"), k = e.target.closest("[data-k]"); if (t) { sorot = sorot === t.dataset.t ? null : t.dataset.t; aliran(); } else if (k) buka(KOLAM.find(x => x.id === k.dataset.k)); };
$("fl").onclick = $("fchips").onclick = klikAlir;

/* ---------- mulai ---------- */
(async () => {
  if (!wajibMasuk()) return;
  if (sesi().peran !== "owner") return location.replace("../pekerja/");
  $("siapa").textContent = sesi().nama || "Pemilik"; $("btn-keluar").onclick = keluar;
  try { H = hitung(await muatData()); } catch (e) { $("sub").innerHTML = `Data belum bisa dibuka. ${esc(e.message)} <button type="button" class="kedua" onclick="location.reload()">Coba lagi</button>`; return; }
  KOLAM = H.kolam; $("isi").hidden = false; $("lg-hari").textContent = BATAS_PAKAN;
  if (!KOLAM.length) { $("isi").hidden = true; $("sub").textContent = "Belum ada kolam di Sheet."; return; }
  /* yang di Sheet tercatat sebagai kolam tapi sebenarnya bukan: tidak digambar, tapi tetap ada di daftar dan total */
  BENTUK = bacaBentuk(H.D.bentuk); PETA = KOLAM.filter(k => !BENTUK.bukan.includes(k.asli.trim().toLowerCase()));
  if (!PETA.length) PETA = KOLAM;
  angkaAtas();
  susunBentuk(PETA); gambar(); tataLetak(true); perluDicek(); daftar(); aliran(); mulaiDetak();
  /* dibuka lagi setelah lama ditinggal: ambil data terbaru, asal tidak sedang mengisi */
  document.addEventListener("visibilitychange", async () => {
    if (document.hidden || sibuk || !sheet.hidden || Date.now() - diambil < 120000) return;
    diambil = Date.now(); try { const d = await muatData(); if (!sibuk && sheet.hidden) segarkan(d); } catch (e) { /* data lama tetap tampil beserta jamnya */ }
  });
  let lebar = stage.clientWidth; new ResizeObserver(() => { if (stage.clientWidth !== lebar) { lebar = stage.clientWidth; tataLetak(true); aliran(); } }).observe(stage);
  new IntersectionObserver(e => tampakPeta = e[0].isIntersecting).observe(stage);
})();
}
