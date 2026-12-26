/* TAMPILAN FORM PEKERJA. Tidak menyentuh sumber data: hanya lewat muatData(), simpanPakan(), mintaUbah() di sumber.js. */
{
const $ = id => document.getElementById(id);
const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const PILIHAN = [.25, .5, 1, 2, 3, 4], MAKS = 4; // sak sekali catat; tombol − dan + bergeser seperempat sak
const angka = n => { const b = Math.floor(n), p = { .25: "¼", .5: "½", .75: "¾" }[n - b]; return n === b ? String(n) : p ? (b || "") + p : n.toLocaleString("id-ID"); };
const sak = n => angka(n) + " sak";
const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"], BLN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const hariIni = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const WJ = { "LJA - 1": "#2f86d6", "LJA - 2": "#12897c", "LJA - 3": "#d98a0b", Onyx: "#8a5cd0" }; // sama dengan peta
const karung = n => `<svg viewBox="0 0 56 60" aria-hidden="true"><path d="M17 5h22l-4 10c9 5 15 14 15 25 0 11-9 16-22 16S6 51 6 40c0-11 6-20 15-25L17 5Z" fill="${WJ[n] || "#7b8fa0"}"/><path d="M20 15h16" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/><path d="M15 36c5-7 13-8 19-4l7-5v17l-7-5c-6 4-14 3-19-3Z" fill="#fff"/></svg>`;
const CENTANG = `<svg viewBox="0 0 72 72" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="36" cy="36" r="30"/><path d="m23 37 9 9 18-19"/></svg>`;

/* KOLAM G (PALANGAN) tampil sebagai Palangan, sama dengan peta */
function nama(n) {
  const k = String(n).match(/\(([^)]+)\)/), isi = k ? k[1] : String(n).replace(/^kolam\s+/i, "");
  const pendek = isi.length > 2 ? isi[0].toUpperCase() + isi.slice(1).toLowerCase() : isi.toUpperCase();
  return { pendek, nama: k ? pendek : "Kolam " + pendek };
}
const kunci = k => k.pendek === "Palangan" ? "GZ" : k.pendek;

let KOLAM = [], PAKAN = [], CATATAN = [], sibuk = false, diambil = 0;
const PEMILIK = sesi().peran === "owner"; // pemilik juga boleh mencatat pakan di sini, dan perbaikannya langsung berlaku
/* isian yang sedang berjalan. ubah = catatan yang sedang diperbaiki, akhir = hasil terakhir */
let S = { kolam: null, jenis: null, qtySak: 0, ubah: null, akhir: null, salah: "" };
const kosongkan = () => Object.assign(S, { kolam: null, jenis: null, qtySak: 0, ubah: null, salah: "" });
const jumlah = () => S.qtySak;
const kolam = id => KOLAM.find(k => k.id === id);
const catatan = id => CATATAN.find(c => c.id === id);
const dariHariIni = () => CATATAN.filter(c => c.date === hariIni());
/* catatan yang sedang diperbaiki tidak ikut dihitung sebagai terpakai, sama dengan stockOf_ */
const sisa = n => Math.round((PAKAN.find(p => p.name === n).sisa + CATATAN.reduce((s, c) => s + (c.type === n && c.id === S.ubah ? c.qtySak : 0), 0)) * 100) / 100;

const LAYAR = {
  kolam: { judul: () => "Kolam mana?", isi: () => {
    const ada = {}; dariHariIni().forEach(c => ada[c.pondId] = (ada[c.pondId] || 0) + c.qtySak);
    const n = dariHariIni().length;
    return `<div class="kolam">${KOLAM.map(k => `<button type="button" data-kolam="${esc(k.id)}" class="${ada[k.id] ? "sudah" : ""}"${k.kosong ? " disabled" : ""} aria-label="${esc(k.nama)}${ada[k.id] ? ", hari ini " + sak(ada[k.id]) : ""}"><b class="${k.pendek.length > 3 ? "pjg" : ""}">${esc(k.pendek)}</b>${k.kosong ? "<small>Kosong</small>" : ada[k.id] ? `<small>✓ ${sak(ada[k.id])}</small>` : ""}</button>`).join("")}</div>`
      + (n ? `<button type="button" class="kedua" data-ke="catatan">Catatan hari ini (${n})</button>` : "")
      + `<p class="akun">${esc(sesi().nama || "")}${PEMILIK ? ' <a href="../pemilik/">Kembali ke peta</a>' : ' <button type="button" id="keluar">Keluar</button>'}</p>`;
  } },
  pakan: { boleh: () => S.kolam, induk: () => S.ubah ? "catatan" : "kolam", judul: () => `${kolam(S.kolam).nama}: pakan apa?`, isi: () => {
    const ada = PAKAN.filter(p => sisa(p.name) > 0), habis = PAKAN.filter(p => sisa(p.name) <= 0);
    return `<div class="pakan">${ada.map(p => `<button type="button" data-jenis="${esc(p.name)}">${karung(p.name)}<b>${esc(p.name)}</b><small>sisa ${sak(sisa(p.name))}</small></button>`).join("")}</div>`
      + (habis.length ? `<p class="habis"><b>Habis:</b> ${habis.map(p => esc(p.name.replace(/ /g, "\u00a0"))).join(", ")}. Kalau karungnya masih ada, beri tahu pemilik.</p>` : "");
  } },
  jumlah: { boleh: () => S.kolam && S.jenis, induk: () => "pakan", judul: () => S.ubah ? "Berapa sak yang benar?" : "Berapa sak?", isi: () => {
    const j = jumlah(), m = sisa(S.jenis), atas = Math.min(MAKS, m);
    return `<p class="ket"><b>${esc(kolam(S.kolam).nama)}, ${esc(S.jenis)}</b> sisa di gudang ${sak(m)}</p>
    <div class="angka">${PILIHAN.map(n => `<button type="button" id="n${n * 100}" data-n="${n}" aria-label="${sak(n)}" aria-pressed="${j === n}"${n > m ? " disabled" : ""}>${angka(n)}</button>`).join("")}</div>
    <div class="lekat"><div class="geser"><button type="button" id="kurang" aria-label="Kurangi seperempat sak"${j < .25 ? " disabled" : ""}>−</button><output>${j ? sak(j) : "0 sak"}</output><button type="button" id="tambah" aria-label="Tambah seperempat sak"${j + .25 > atas ? " disabled" : ""}>+</button></div>
    <p class="salah" role="alert">${esc(S.salah)}</p>
    <button type="button" class="utama" id="simpan"${j ? "" : " disabled"}>${S.ubah && !PEMILIK ? "Kirim ke pemilik" : "Simpan"}</button></div>`;
  } },
  selesai: { boleh: () => S.akhir, induk: () => "kolam", judul: () => S.akhir.tersimpan ? "Sudah tersimpan" : "Selesai", isi: () => {
    const a = S.akhir;
    return `<div class="hasil">${CENTANG}<b>${esc(kolam(a.pondId).nama)}</b><span>${esc(a.type)}, ${sak(a.qtySak)}</span></div>
    <button type="button" class="utama" data-ke="kolam">Catat kolam lain</button>
    <button type="button" class="kedua" data-lagi="${esc(a.pondId)}">Pakan lain untuk ${esc(kolam(a.pondId).nama)}</button>
    <button type="button" class="kedua" data-catatan="${esc(a.id)}">Ada yang salah</button>`;
  } },
  catatan: { induk: () => S.ubah ? "daftar" : "kolam", judul: () => S.ubah ? "Apa yang salah?" : "Catatan hari ini", isi: () => {
    if (S.ubah) { const c = catatan(S.ubah);
      return `<div class="hasil"><b>${esc(kolam(c.pondId).nama)}</b><span>${esc(c.type)}, ${sak(c.qtySak)}</span></div>
      <p class="ket">${PEMILIK ? "Catatan langsung berubah." : "Pemilik akan memeriksa dulu sebelum catatan ini berubah."}</p>
      <button type="button" class="kedua" id="u-jumlah">Jumlahnya salah</button>
      <button type="button" class="kedua" id="u-jenis">Pakannya salah</button>
      <button type="button" class="kedua merah" id="u-hapus">Kolamnya salah, hapus</button><p class="salah" role="alert">${esc(S.salah)}</p>`; }
    const l = dariHariIni();
    return l.length ? `<p class="ket">Ketuk catatan yang salah.</p><div class="daftar">${l.slice().reverse().map(c => `<button type="button" data-catatan="${esc(c.id)}"${c.minta ? " disabled" : ""}><b>${esc(kolam(c.pondId).nama)}</b><span>${esc(c.type)}, ${sak(c.qtySak)}${c.minta === "delete" ? ". Minta dihapus" : c.minta ? `. Minta diganti: ${esc(c.usulan.type)}, ${sak(c.usulan.qtySak)}` : ""}</span><i>${c.minta ? "Menunggu" : "Perbaiki"}</i></button>`).join("")}</div>` : `<p class="ket">Belum ada catatan hari ini.</p>`;
  } }
};

let kini = "kolam";
function gambar(pindah) {
  const h = location.hash.slice(1); kini = LAYAR[h] && (!LAYAR[h].boleh || LAYAR[h].boleh()) ? h : "kolam";
  if (kini === "kolam") kosongkan();
  if (kini === "selesai") S.ubah = null;
  const d = new Date(), L = LAYAR[kini], fokus = document.activeElement && document.activeElement.id;
  $("tgl").textContent = `${HARI[d.getDay()]}, ${d.getDate()} ${BLN[d.getMonth()]}`;
  $("judul").textContent = L.judul(); $("isi").innerHTML = L.isi();
  $("kembali").hidden = kini === "kolam"; $("logo").hidden = kini !== "kolam";
  if (pindah) { scrollTo(0, 0); $("judul").focus({ preventScroll: true }); } else if (fokus && $(fokus)) $(fokus).focus({ preventScroll: true });
}
const ke = (l, ganti) => { S.salah = ""; if (location.hash === "#" + l) gambar(true); else if (ganti) location.replace("#" + l); else location.hash = l; };
addEventListener("hashchange", () => { S.salah = ""; gambar(true); });
document.addEventListener("visibilitychange", () => { if (document.hidden || !KOLAM.length) return;
  gambar(); if (kini === "kolam" && !sibuk && Date.now() - diambil > 120000) ambil().then(() => { if (kini === "kolam") gambar(); }).catch(() => {});
});
$("kembali").onclick = () => {
  const p = LAYAR[kini].induk();
  if (p === "daftar") { S.ubah = null; return ke("catatan"); }
  const dulu = location.hash;
  if (kini === "selesai" || history.length < 2) return ke(p, true);
  history.back(); setTimeout(() => { if (location.hash === dulu) ke(p, true); }, 250);
};

async function simpan() {
  if (sibuk) return;
  const q = jumlah(), m = sisa(S.jenis);
  if (!q || q > MAKS) return;
  if (q > m) { S.salah = `Tidak cukup. Sisa di gudang ${sak(m)}.`; return gambar(); }
  sibuk = true; $("simpan").disabled = true; $("simpan").textContent = "Menyimpan…";
  try {
    if (S.ubah) return await minta("edit", { date: catatan(S.ubah).date, type: S.jenis, qtySak: q });
    const pakan = { pondId: S.kolam, date: hariIni(), type: S.jenis, qtySak: q }, r = await simpanPakan(pakan);
    if (r.salah) throw new Error(r.salah);
    const c = { ...pakan, id: r.id };
    PAKAN.find(p => p.name === c.type).sisa = r.sisa;
    CATATAN.push(c); kosongkan(); S.akhir = { ...c, tersimpan: true }; ke("selesai", true);
  } catch (e) { S.salah = "Belum tersimpan. " + (e.message || "Coba lagi."); gambar(); }
  finally { sibuk = false; }
}
async function minta(aksi, usulan) {
  const r = await mintaUbah(S.ubah, aksi, usulan);
  if (r.salah) throw new Error(r.salah);
  if (r.langsung) await ambil(); else Object.assign(catatan(S.ubah), { minta: aksi, usulan });
  kosongkan(); ke("catatan", true);
}

$("isi").addEventListener("click", async e => {
  const b = e.target.closest("button"); if (!b || b.disabled || sibuk) return;
  const d = b.dataset;
  if (d.ke) { if (d.ke === "catatan") S.ubah = null; return ke(d.ke); }
  if (d.kolam || d.lagi) { kosongkan(); S.kolam = d.kolam || d.lagi; return ke("pakan"); }
  if (d.jenis) { if (d.jenis !== S.jenis) S.qtySak = 0; S.jenis = d.jenis; return ke("jumlah"); }
  if (d.catatan) { const c = catatan(d.catatan); if (c.minta) return; kosongkan(); S.ubah = c.id; return ke("catatan"); }
  if (d.n) S.qtySak = +d.n;
  else if (b.id === "kurang") S.qtySak -= .25;
  else if (b.id === "tambah") S.qtySak += .25;
  else if (b.id === "simpan") return simpan();
  else if (b.id === "keluar") { b.disabled = true; return keluar(); }
  else if (b.id === "u-jumlah" || b.id === "u-jenis") {
    const c = catatan(S.ubah); Object.assign(S, { kolam: c.pondId, jenis: c.type, qtySak: c.qtySak });
    return ke(b.id === "u-jenis" ? "pakan" : "jumlah");
  } else if (b.id === "u-hapus") {
    sibuk = true;
    try { await minta("delete", {}); } catch (x) { S.salah = "Belum terkirim. " + (x.message || "Coba lagi."); gambar(); } finally { sibuk = false; }
    return;
  } else return;
  S.salah = ""; gambar();
});

async function ambil() {
  const D = await muatData(); diambil = Date.now();
  KOLAM = D.ponds.map(p => ({ id: p.id, ...nama(p.name), kosong: !!p.kosongSejak })).sort((a, b) => /^\d/.test(a.pendek) - /^\d/.test(b.pendek) || kunci(a).localeCompare(kunci(b), "id", { numeric: true }));
  PAKAN = D.pakan; CATATAN = D.catatan;
}
async function mulai() {
  try { await ambil(); gambar(); }
  catch (e) { $("judul").textContent = "Belum bisa dibuka"; $("isi").innerHTML = `<p class="ket">${esc(e.message)}</p><button type="button" class="utama" id="ulang">Coba lagi</button>`; $("ulang").onclick = () => { $("judul").textContent = "Memuat…"; $("isi").innerHTML = ""; mulai(); }; }
}
if (wajibMasuk()) mulai();
}
