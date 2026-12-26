/* HITUNGAN. Aturannya sama dengan Tebar v2 (Index.html): FIFO nota, biaya per siklus, stok 14 hari. */
const BATAS_PAKAN = 10; // hari tanpa catatan pakan sebelum kolam ditandai

const jumlah = (a, f) => a.reduce((s, x) => s + f(x), 0);
const bulat2 = n => Math.round(n * 100) / 100;
const keTgl = s => { const p = String(s).split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); };
const selisihHari = (a, b) => Math.round((keTgl(b) - keTgl(a)) / 864e5);
const teksTgl = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const geserHari = (s, n) => { const d = keTgl(s); d.setDate(d.getDate() + n); return teksTgl(d); };

/* pakan keluar diambil dari nota paling lama yang tanggalnya tidak melewati tanggal pemberian */
function bagiNota(D) {
  const urut = (a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : (a.createdAt || 0) - (b.createdAt || 0);
  const nota = D.purchases.slice().sort(urut).map(p => ({ p, pakai: 0 }));
  const biaya = {}, tanpaNota = {};
  D.feeds.slice().sort(urut).forEach(f => {
    let perlu = f.qtySak;
    for (const n of nota) {
      if (perlu <= 1e-9) break;
      if (n.p.type !== f.type || n.p.date > f.date) continue;
      const sisa = n.p.qtySak - n.pakai;
      if (sisa <= 1e-9) continue;
      const ambil = Math.min(sisa, perlu);
      n.pakai += ambil; perlu -= ambil;
      biaya[f.id] = (biaya[f.id] || 0) + ambil * n.p.price;
    }
    if (perlu > 1e-9) tanpaNota[f.id] = perlu;
  });
  return { nota, biaya, tanpaNota };
}

function siklus(D, B, pondId, c) {
  const kg = {}; D.feedTypes.forEach(t => kg[t.name] = t.kgPerSak);
  const milik = r => r.pondId === pondId && r.cycle === c;
  const pakan = D.feeds.filter(milik), bibit = D.seeds.filter(milik), panen = D.harvests.filter(milik), biayaPanen = D.harvestCosts.filter(milik);
  const jenis = {};
  pakan.forEach(f => {
    const e = jenis[f.type] || (jenis[f.type] = { nama: f.type, sak: 0, kg: 0, rp: 0 });
    e.sak += f.qtySak; e.kg += f.qtySak * (kg[f.type] || 30); e.rp += B.biaya[f.id] || 0;
  });
  const o = {
    c, pakan, bibit, panen, biayaPanen,
    jenis: Object.values(jenis).sort((a, b) => b.sak - a.sak),
    sak: jumlah(pakan, f => f.qtySak),
    kg: jumlah(pakan, f => f.qtySak * (kg[f.type] || 30)),
    rpPakan: jumlah(pakan, f => B.biaya[f.id] || 0),
    tanpaNota: jumlah(pakan, f => B.tanpaNota[f.id] || 0),
    rpBibit: jumlah(bibit, s => s.cost),
    kgPanen: jumlah(panen, h => h.qtyKg), rpPanen: jumlah(panen, h => h.qtyKg * h.price),
    rpBiayaPanen: jumlah(biayaPanen, x => x.amount),
    akhir: pakan.map(f => f.date).sort().pop() || ""
  };
  o.biaya = o.rpBibit + o.rpPakan + o.rpBiayaPanen;
  return o;
}

/* sampai kolom satuan ada di tab Seeds, satuan ditebak: 1.000 ke atas = ekor */
const satuanBibit = s => s.satuan || (s.qty >= 1000 ? "ekor" : "gelas");

function namaKolam(n) {
  const k = String(n).match(/\(([^)]+)\)/);
  const isi = k ? k[1] : String(n).replace(/^kolam\s+/i, "");
  const rapi = isi.length > 2 ? isi[0].toUpperCase() + isi.slice(1).toLowerCase() : isi.toUpperCase();
  return { nama: k ? rapi : "Kolam " + rapi, kode: rapi.length > 3 ? rapi.slice(0, 3) : rapi };
}

function hitung(D) {
  const hariIni = D.diambil || teksTgl(new Date());
  const B = bagiNota(D);
  const kolam = D.ponds.map(p => {
    const kini = siklus(D, B, p.id, p.currentCycle), lama = [];
    for (let c = p.currentCycle - 1; c >= 1; c--) lama.push(siklus(D, B, p.id, c));
    const semua = D.feeds.filter(f => f.pondId === p.id).map(f => f.date).sort();
    const akhir = semua[semua.length - 1] || "";
    const jeda = akhir ? selisihHari(akhir, hariIni) : null;
    /* siklus yang baru mulai tidak langsung ditandai: dihitung dari tanggal mulai kalau lebih baru */
    const diam = akhir ? selisihHari(akhir > p.startDate ? akhir : p.startDate, hariIni) : null;
    return {
      id: p.id, asli: p.name, ...namaKolam(p.name), mulai: p.startDate, umur: Math.max(0, selisihHari(p.startDate, p.kosongSejak || hariIni)), kosong: p.kosongSejak || "",
      siklusKe: p.currentCycle, kini, lama, akhir, jeda,
      diam, telat: diam !== null && diam > BATAS_PAKAN && !kini.panen.length && !p.kosongSejak,
      tanpaBibit: !kini.bibit.length,
      panenHilang: lama.filter(s => s.sak > 0 && !s.panen.length)
    };
  }).sort((a, b) => /\d/.test(a.kode) - /\d/.test(b.kode) || urutKode(a).localeCompare(urutKode(b), "id", { numeric: true }));
  const dari = geserHari(hariIni, -13);
  const stok = D.feedTypes.map(t => {
    const fs = D.feeds.filter(f => f.type === t.name), ns = B.nota.filter(n => n.p.type === t.name);
    const sisa = bulat2(jumlah(ns, n => n.p.qtySak) - jumlah(fs, f => f.qtySak));
    const awal = fs.map(f => f.date).sort()[0];
    const rentang = awal ? Math.max(1, Math.min(14, selisihHari(awal, hariIni) + 1)) : 1;
    const rata = jumlah(fs.filter(f => f.date >= dari), f => f.qtySak) / rentang;
    const cukup = rata > 0 ? sisa / rata : null;
    return {
      nama: t.name, kgPerSak: t.kgPerSak, sisa, rata, cukup, fisik: D.stockCount[t.name], dipakai: fs.length + ns.length > 0,
      nilai: jumlah(ns, n => Math.max(0, n.p.qtySak - n.pakai) * n.p.price),
      status: sisa <= 0 ? "Habis" : cukup === null ? "Aman" : cukup < 3 ? "Menipis" : cukup < 7 ? "Perhatian" : "Aman"
    };
  });
  return { hariIni, kolam, stok, D };
}
/* Palangan ikut di sebelah Kolam G */
const urutKode = k => k.nama === "Palangan" ? "GZ" : k.kode;
if (typeof module !== "undefined") module.exports = { hitung, bagiNota };
