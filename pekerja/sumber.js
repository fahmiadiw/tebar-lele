/* SUMBER DATA FORM PEKERJA, dari Google Sheet lewat Code.gs.
   Isinya hanya nama kolam, sisa stok, dan catatan orang yang sedang masuk. Tidak ada angka uang. */
const muatData = async () => (await kirim("dataPekerja")).data;
const simpanPakan = async pakan => { const h = await kirimSimpan("catatPakan", pakan); return { tersimpan: true, id: h.id, sisa: h.sisa }; };
const mintaUbah = async (id, aksi, usulan) => { const h = await kirimSimpan("mintaUbah", { id, aksi, usulan }); return { tersimpan: true, langsung: h.langsung }; };
