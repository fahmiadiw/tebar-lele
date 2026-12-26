/* BENTUK KOLAM. Kosong = semua kolam memakai DENAH_SEMENTARA di bawah (karangan).
   Setelah survei, isi per id kolam (kolom id di tab Ponds) dengan titik [bujur, lintang]
   keliling kolam, minimal 3 titik. Contoh:
     "id-kolam": [[104.91124, -5.37136], [104.91130, -5.37129], [104.91134, -5.37137]]
   Boleh diisi bertahap: kolam yang belum disurvei ditaruh di bawah yang sudah.
   Kolam baru di Sheet otomatis ikut tampil. */
const BENTUK_KOLAM = {};

/* DENAH SEMENTARA, karangan sampai ada survei: [x, y, lebar, tinggi] dalam meter.
   Pinggirnya dibuat tidak beraturan oleh peta.js. Kunci = huruf atau nomor kolam. */
const DENAH_SEMENTARA = {
  A: [0, 0, 12.5, 12], B: [14.5, 1, 12.5, 10.5], C: [2, 14, 24, 10.5], D: [0, 26.5, 12, 13.5], E: [14, 27, 13, 12.5],
  F: [0, 45, 14, 11], G: [16, 45, 11.5, 12.5], Pal: [3, 59.5, 23, 10], H: [1, 71.5, 15, 10.5],
  I: [35, -1, 24, 11], J: [34.5, 12, 12.5, 14], K: [49, 12.5, 13, 12], L: [35, 28, 13.5, 12], M: [50.5, 27, 12, 13],
  1: [48.5, 45, 13.5, 12], 2: [34.5, 59, 12.5, 11], 3: [49, 59.5, 12.5, 10], 4: [36, 72, 22, 10],
  gudang: [40.5, 49]
};
