/* SUMBER DATA PETA PEMILIK, dari Google Sheet lewat Code.gs.
   Setiap simpan mengembalikan { tersimpan: true, data } dengan data terbaru dari Sheet. */
const muatData = async () => (await kirim("dataPemilik")).data;
const simpanKeSheet = async (aksi, isi) => ({ tersimpan: true, data: (await kirimSimpan(aksi, isi)).data });
const simpanBelanja = nota => simpanKeSheet("belanja", nota);       // { date, type, qtySak, price per sak, vendor }
const simpanPanen = panen => simpanKeSheet("panen", panen);         // { pondId, cycle, date, notes, lines, costs, kosong }
const simpanBibit = bibit => simpanKeSheet("bibit", bibit);         // { pondId, cycle, date, satuan, qty, size, cost, notes, siklusBaru }
const batalKosong = pondId => simpanKeSheet("batalKosong", { pondId });
const putuskan = (id, setuju) => simpanKeSheet("putusan", { id, setuju }); // permintaan pekerja
