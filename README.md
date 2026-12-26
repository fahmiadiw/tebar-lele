# Tebar Lele, tampilan web

Peta kolam untuk Pemilik dan form pakan untuk pekerja. Datanya di Google Sheet, lewat Apps Script.

- `index.html`: halaman masuk. Pemilik diarahkan ke `pemilik/`, pekerja ke `pekerja/`.
- `pengaturan.js`: alamat Apps Script (`/exec`). Satu-satunya yang diisi saat memasang.
- `sambung.js`: pengirim data ke Apps Script.
- `pemilik/bentuk-kolam.js`: pembaca letak kolam. Letaknya sendiri disimpan di tab BentukKolam di Google Sheet.

Repo ini publik. Jangan menaruh data peternak, ekspor Excel, atau PIN di sini.
