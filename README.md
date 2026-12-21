# Website UMKM Bandeng Presto Duri Lunak H. Tatang (Kebumen)

Landing page sederhana satu halaman untuk UMKM **Bandeng Presto Duri Lunak H. Tatang** (Sejak 1975, Pasar Tumenggungan, Kebumen).

## Struktur Folder

- `index.html` — Halaman utama landing page (Hero, Fakta & Legalitas, Produk, Tentang Kami, Lokasi Kios & Kontak).
- `styles.css` — Styling responsif tanpa gradient, menggunakan palet warna merah-krem khas kemasan H. Tatang.
- `script.js` — Toggle menu navigasi mobile yang ringan.
- `assets/` — Foto produk, foto kios, dan logo resmi UMKM.
- `.agents/skills/` — Skill `frontend-design` dan `web-design-guidelines` dari GitHub.
- `.gitignore` — Mengecualikan folder `doc/` agar dokumen pribadi (NIB, PIRT, HALAL, NIK, dan kredensial OSS) tidak ikut terunggah ke repositori publik GitHub.

---

## Cara Deploy ke GitHub Pages & Google Sites (`sites.google.com`)

Agar website tetap memiliki URL **`sites.google.com/...`** sekaligus tampil penuh dengan desain kustom dari repositori GitHub:

### 1. Push ke GitHub & Aktifkan GitHub Pages

Jalankan perintah berikut di folder proyek:

```powershell
git init
git add .
git commit -m "Initial landing page Bandeng Presto H. Tatang"
git branch -M main
git remote add origin https://github.com/by-amruu/website-bandeng-presto-umkm.git
git push -u origin main
```

Lalu di GitHub:
1. Buka repositori `by-amruu/website-bandeng-presto-umkm`.
2. Masuk ke **Settings** → **Pages**.
3. Pada bagian **Build and deployment**, pilih **Deploy from a branch**.
4. Pilih branch **`main`** dan folder **`/ (root)`**, lalu klik **Save**.
5. Tunggu 1–2 menit hingga muncul URL GitHub Pages:
   `https://by-amruu.github.io/website-bandeng-presto-umkm/`

### 2. Pasang di Google Sites (Agar URL Menggunakan `sites.google.com`)

1. Buka [Google Sites](https://sites.google.com/) dan buat situs baru (atau buka situs yang sudah ada).
2. Di panel kanan, buka tab **Pages** → klik tombol **`+`** → pilih **Full page embed**.
3. Beri nama halaman (misalnya `Beranda`), lalu masukkan URL GitHub Pages:
   `https://by-amruu.github.io/website-bandeng-presto-umkm/`
4. Klik **Publish** dan atur alamat situs Anda, misalnya:
   `https://sites.google.com/view/bandeng-presto-haji-tatang`

> **Keuntungan metode ini:** Setiap kali Anda memperbarui kode di GitHub (`git push`), tampilan di Google Sites akan otomatis ikut terbarui tanpa perlu menyalin ulang kode.
