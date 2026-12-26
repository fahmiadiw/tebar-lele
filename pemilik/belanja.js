/* FORM CATAT BELANJA PAKAN. Hanya mengurus isian; menyimpan lewat simpanBelanja() di sumber.js. */
const bacaRp = s => +String(s || "").replace(/\D/g, "");
/* 1.250 = seribu dua ratus lima puluh; 2,5 dan 2.5 = dua setengah */
const bacaSak = s => { let t = String(s || "").trim(); if (/^[1-9]\d{0,2}(\.\d{3})+(,\d*)?$/.test(t)) t = t.replace(/\./g, ""); const n = Number(t.replace(",", ".")); return isFinite(n) ? Math.round(n * 100) / 100 : 0; };
const isianBaru = () => ({ hari: 0, tanggal: "", jenis: "", sak: "", cara: "sak", uang: "", ket: "" });

/* hasil: nota siap simpan, atau pesan kesalahan pertama beserta isian yang harus diperbaiki */
function periksaBelanja(f, hariIni) {
  const sak = bacaSak(f.sak), uang = bacaRp(f.uang), date = f.hari === 2 ? f.tanggal : geserHari(hariIni, -f.hari);
  const harga = f.cara === "sak" ? uang : sak > 0 ? Math.round(uang / sak * 100) / 100 : 0;
  const o = { sak, harga, total: f.cara === "sak" ? sak * uang : uang, date };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) o.salah = ["Pilih tanggal belinya.", "b-tgl"];
  else if (date > hariIni) o.salah = ["Tanggalnya belum lewat. Cek lagi.", "b-tgl"];
  else if (!f.jenis) o.salah = ["Pilih jenis pakannya.", ""];
  else if (!(sak > 0)) o.salah = ["Isi jumlah saknya.", "b-sak"];
  else if (sak > 100000) o.salah = ["Jumlah saknya terlalu besar.", "b-sak"];
  else if (!(uang > 0)) o.salah = [f.cara === "sak" ? "Isi harga per saknya." : "Isi total belanjanya.", "b-uang"];
  o.nota = { date, type: f.jenis, qtySak: sak, price: harga, vendor: f.ket.trim() };
  return o;
}
