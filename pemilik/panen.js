/* FORM CATAT PANEN. Hanya mengurus isian; menyimpan lewat simpanPanen() di sumber.js. */
const KATEGORI = D => D.harvestCats && D.harvestCats.length ? D.harvestCats : ["Pecel", "Super", "Grandong", "Palangan"];
const JENIS_BIAYA = D => D.costLabels || ["Tukang", "Kopi & konsumsi", "Lain-lain"];

/* harga awal tiap kategori diambil dari panen terakhir, seperti di v2 */
function panenBaru(D, pondId, cycle, lama) {
  const harga = {}, ribuan = n => Number(n).toLocaleString("id-ID");
  D.harvests.slice().sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : (a.createdAt || 0) - (b.createdAt || 0)).forEach(h => { if (h.price > 0) harga[h.category] = ribuan(h.price); });
  return { pondId, cycle, hari: lama ? 2 : 0, tanggal: "", kg: {}, harga, biaya: {}, ket: "", lama, sisa: "" };
}

function periksaPanen(f, D, hariIni) {
  const date = f.hari === 2 ? f.tanggal : geserHari(hariIni, -f.hari);
  const lines = KATEGORI(D).map((c, i) => ({ i, category: c, qtyKg: bacaSak(f.kg[c]), price: bacaRp(f.harga[c]) })).filter(l => l.qtyKg > 0);
  const costs = JENIS_BIAYA(D).map(l => ({ label: l, amount: bacaRp(f.biaya[l]) })).filter(c => c.amount > 0);
  const o = { kg: bulat2(jumlah(lines, l => l.qtyKg)), masuk: jumlah(lines, l => l.qtyKg * l.price), biaya: jumlah(costs, c => c.amount) };
  const kosong = lines.find(l => !l.price), besar = lines.find(l => l.qtyKg > 100000);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) o.salah = ["Pilih tanggal panennya.", "p-tgl"];
  else if (date > hariIni) o.salah = ["Tanggalnya belum lewat. Cek lagi.", "p-tgl"];
  else if (!lines.length) o.salah = ["Isi berat minimal satu kategori.", "p-kg0"];
  else if (besar) o.salah = [`Berat ${besar.category} terlalu besar.`, "p-kg" + besar.i];
  else if (kosong) o.salah = [`Isi harga ${kosong.category} per kg.`, "p-hg" + kosong.i];
  else if (!f.lama && !f.sisa) o.salah = ["Pilih dulu: kolamnya kosong atau masih ada ikan.", "p-sisa"];
  o.panen = { kosong: f.sisa === "kosong", pondId: f.pondId, cycle: f.cycle, date, notes: f.ket.trim(), lines: lines.map(({ i, ...l }) => l), costs };
  return o;
}
