# Dejosh Notes (Aplikasi Notes CRUD)

Aplikasi catatan berbasis web dengan fitur **CRUD** lengkap, tanpa dependensi eksternal (`npm install` tidak diperlukan).

Mendukung **mode hybrid**:
- **Versi Web (GitHub Pages)**: menyimpan catatan secara otomatis di `localStorage` browser.
- **Versi Lokal (`node server.js`)**: menyimpan catatan secara permanen di `data/notes.json`.

## Fitur
- **Create**: Membuat catatan baru lengkap dengan judul, isi, kategori, warna kartu, dan opsi sematkan.
- **Read**: Menampilkan daftar catatan, pencarian instan (`/`), filter kategori, dan modal baca detail.
- **Update**: Mengubah judul, isi, kategori, warna, dan status sematan kapan saja.
- **Delete**: Menghapus catatan dengan dialog konfirmasi.

## Versi Web (GitHub Pages)
Repositori ini dilengkapi workflow GitHub Actions di `.github/workflows/pages.yml` untuk men-deploy folder `public/` otomatis setiap kali ada `git push` ke branch `main`.

Jika baru pertama kali mengaktifkan GitHub Pages di repositori:
1. Buka **Settings** → **Pages** di GitHub.
2. Pada bagian **Build and deployment** → **Source**, pilih **GitHub Actions**.
3. Tunggu workflow selesai, lalu buka URL yang ditampilkan (`https://josias10.github.io/dejoshnotes/`).

## Menjalankan Secara Lokal
```powershell
cd "C:\Users\josia\OneDrive\Documents\antigravity"
node server.js
```

Lalu buka browser di `http://localhost:3000`.
