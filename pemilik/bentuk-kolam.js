/* LETAK KOLAM. Letak yang asli disimpan di tab BentukKolam di Google Sheet, bukan di sini, karena repo ini publik.
   Satu baris satu bentuk, satuannya meter, y makin besar ke bawah:
     kolam | KOLAM A | 0,0; 12,0; 12,10; 0,10      nama sama dengan tab Ponds; yang belum ada di sana digambar pucat
     lain | X | ...                                petak lain, hanya digambar pucat
     bukan kolam | NAMA                            ada di tab Ponds tapi bukan kolam: tidak digambar, catatannya tetap ada
     jalan | Jalan | x,y; x,y; ...                 garis tengah jalan
     gudang | Gudang | x,y                         titik tengah gudang
   Kalau titiknya bujur,lintang dari survei, tambahkan satu baris: satuan | derajat
   Kolam yang belum punya baris ditaruh di tempat kosong. Kalau tabnya kosong, dipakai DENAH_SEMENTARA. */
function bacaBentuk(baris) {
  const b = { kolam: {}, lain: [], jalan: [], gudang: null, bukan: [] }; let L = [];
  for (const t of baris || []) {
    const [jenis, nama = "", titik = ""] = t.split("|").map(x => x.trim());
    if (jenis.toLowerCase() === "bukan kolam") { b.bukan.push(nama.toLowerCase()); continue; }
    const p = titik.split(";").map(q => q.split(",").map(Number)).filter(q => q.length === 2 && q.every(Number.isFinite));
    if (p.length) L.push({ jenis: jenis.toLowerCase(), nama, p });
  }
  if ((baris || []).some(t => /^\s*satuan\s*\|\s*derajat/i.test(t)) && L.length) {
    const [lo, la] = L[0].p[0], c = Math.cos(la * Math.PI / 180); L.forEach(l => l.p = l.p.map(q => [(q[0] - lo) * 111320 * c, (la - q[1]) * 110574]));
  }
  /* jarak kosong antarblok dipersingkat, supaya kolamnya tidak kekecilan di HP */
  const petak = L.filter(l => (l.jenis === "kolam" || l.jenis === "lain") && l.p.length > 2);
  if (!petak.length) return b;
  const ringkas = [0, 1].map(s => {
    const R = petak.map(l => l.p.map(q => q[s])).map(v => [Math.min(...v), Math.max(...v)]).sort((x, y) => x[0] - y[0]), G = []; let ujung = R[0][1];
    for (const [x, y] of R) { if (x - ujung > 4) G.push([ujung, x]); ujung = Math.max(ujung, y); }
    return v => v - G.reduce((n, [x, y]) => n + Math.max(0, Math.min(v, y) - x) * (1 - 4 / (y - x)), 0);
  });
  for (const l of L) {
    const p = l.p.map(q => [ringkas[0](q[0]), ringkas[1](q[1])]);
    if (l.jenis === "kolam" && p.length > 2) b.kolam[l.nama.toLowerCase()] = p; else if (l.jenis === "lain" && p.length > 2) b.lain.push({ nama: l.nama, titik: p });
    else if (l.jenis === "jalan" && p.length > 1) b.jalan.push(p); else if (l.jenis === "gudang") b.gudang = p[0];
  }
  return b;
}

/* DENAH SEMENTARA, karangan, dipakai selama tab BentukKolam masih kosong: [x, y, lebar, tinggi] dalam meter.
   Pinggirnya dibuat tidak beraturan oleh peta.js. Kunci = huruf atau nomor kolam. */
const DENAH_SEMENTARA = {
  A: [0, 0, 12.5, 12], B: [14.5, 1, 12.5, 10.5], C: [2, 14, 24, 10.5], D: [0, 26.5, 12, 13.5], E: [14, 27, 13, 12.5],
  F: [0, 45, 14, 11], G: [16, 45, 11.5, 12.5], Pal: [3, 59.5, 23, 10], H: [1, 71.5, 15, 10.5],
  I: [35, -1, 24, 11], J: [34.5, 12, 12.5, 14], K: [49, 12.5, 13, 12], L: [35, 28, 13.5, 12], M: [50.5, 27, 12, 13],
  1: [48.5, 45, 13.5, 12], 2: [34.5, 59, 12.5, 11], 3: [49, 59.5, 12.5, 10], 4: [36, 72, 22, 10],
  gudang: [40.5, 49]
};
