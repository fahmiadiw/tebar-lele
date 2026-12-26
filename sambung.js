/* SAMBUNGAN KE APPS SCRIPT. Dipakai halaman masuk, peta Pemilik, dan form pekerja.
   Setiap permintaan dikirim ke doPost di Code.gs: { aksi, token, kunci, isi }. */
const SIMPANAN = "tebar-lele-masuk";
const sesi = () => { try { return JSON.parse(localStorage.getItem(SIMPANAN)) || {}; } catch (e) { return {}; } };
const simpanSesi = s => s ? localStorage.setItem(SIMPANAN, JSON.stringify(s)) : localStorage.removeItem(SIMPANAN);
const tunggu = ms => new Promise(r => setTimeout(r, ms));
class GalatSinyal extends Error {}

async function kirim(aksi, isi, kunci) {
  if (!ALAMAT) throw new Error("Alamat Apps Script belum diisi di pengaturan.js.");
  const batas = new AbortController(), jam = setTimeout(() => batas.abort(), 45000);
  let h;
  try {
    /* teks biasa, bukan JSON: Apps Script tidak bisa menjawab pemeriksaan awal browser untuk JSON */
    const r = await fetch(ALAMAT, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ aksi, token: sesi().token, kunci, isi }), signal: batas.signal });
    h = await r.json();
  } catch (e) { throw new GalatSinyal("Tidak tersambung. Periksa sinyal, lalu coba lagi."); } finally { clearTimeout(jam); }
  if (h.expired) { simpanSesi(null); location.replace("../?habis=1"); return new Promise(() => {}); }
  if (!h.ok) throw new Error(h.error || "Ditolak oleh server.");
  return h;
}

/* Menyimpan. Kalau sinyal putus, kiriman ulang yang isinya sama memakai kunci yang sama,
   jadi Code.gs tahu itu catatan yang sama dan tidak mencatat dua kali. */
const TERTUNDA = {};
async function kirimSimpan(aksi, isi) {
  const sidik = aksi + JSON.stringify(isi), lama = TERTUNDA[sidik];
  const t = TERTUNDA[sidik] = lama && Date.now() - lama.waktu < 30 * 60000 ? lama : { waktu: Date.now(), kunci: Date.now().toString(36) + "-" + Array.from(crypto.getRandomValues(new Uint32Array(3)), n => n.toString(36)).join("") };
  for (let ke = 1; ; ke++) {
    try { const h = await kirim(aksi, isi, t.kunci); delete TERTUNDA[sidik]; return h; } catch (e) {
      const masihJalan = /masih diproses/.test(e.message);
      if (!(e instanceof GalatSinyal) && !masihJalan) { delete TERTUNDA[sidik]; throw e; }
      if (ke === 3) throw e;
      await tunggu(2500 * ke);
    }
  }
}

function wajibMasuk() { if (!sesi().token) { location.replace("../"); return false; } return true; }
async function keluar() { try { await kirim("keluar"); } catch (e) { /* tetap keluar di HP ini */ } simpanSesi(null); location.replace("../"); }
