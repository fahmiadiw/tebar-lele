/* FORM CATAT BIBIT. Hanya mengurus isian; menyimpan lewat simpanBibit() di sumber.js.
   mulai = tanggal mulai siklus yang ditawarkan sebagai tanggal tebar (kosong kalau tidak ada). */
const bibitBaru = (pondId, cycle, siklusBaru, mulai) => ({ pondId, cycle, siklusBaru, mulai, hari: mulai ? 3 : siklusBaru ? 0 : 2, tanggal: "", satuan: "gelas", jumlah: "", ukuran: "", uang: "", ket: "" });

function periksaBibit(f, hariIni, kosongSejak) {
  const date = f.hari === 3 ? f.mulai : f.hari === 2 ? f.tanggal : geserHari(hariIni, -f.hari), qty = bacaSak(f.jumlah), cost = bacaRp(f.uang);
  const o = { qty, cost };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) o.salah = ["Pilih tanggal tebarnya.", "i-tgl"];
  else if (date > hariIni) o.salah = ["Tanggalnya belum lewat. Cek lagi.", "i-tgl"];
  else if (f.siklusBaru && kosongSejak && date < kosongSejak) o.salah = ["Tanggal tebar lebih awal dari tanggal kolam dikosongkan.", "i-tgl"];
  else if (qty < 0 || qty !== Math.floor(qty) || (f.jumlah.trim() && !qty)) o.salah = ["Jumlah bibit harus angka bulat.", "i-jml"];
  else if (!(cost > 0)) o.salah = ["Isi total harga bibitnya.", "i-uang"];
  o.bibit = { pondId: f.pondId, cycle: f.cycle, date, satuan: f.satuan, qty, size: f.ukuran.trim(), cost, notes: f.ket.trim(), siklusBaru: f.siklusBaru };
  return o;
}
