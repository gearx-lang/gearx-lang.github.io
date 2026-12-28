# Panduan Diagnostik & Dukungan

Saat kode ditolak oleh compiler, `rotor` menampilkan kode error, lokasi baris dan kolom, alasan penolakan, serta petunjuk perbaikan (`hint`).

## Cara Membaca Pesan Error

Contoh pesan dari `rotor`:

```text
src/main.gex:18:15: error[E0570]: method "bump" takes 'self: lend mut'; call it as 'mut c.bump(...)'
  hint: 'mut' shows at the call that c can change
```

- **`error[E0570]`** — Kode kategori kesalahan.
- **`src/main.gex:18:15`** — Berkas, nomor baris, dan kolom tempat kesalahan terjadi.
- **`hint:`** — Langkah langsung untuk memperbaiki kode tersebut.

## Kelompok Kode Error

| Kode | Kategori |
|---|---|
| `E01xx` | Karakter atau penulisan literal tidak valid |
| `E02xx` | Kesalahan sintaks dan penulisan struktur blok |
| `E03xx` | Nama tidak ditemukan, visibilitas default privat/`pub`, atau aturan blok `Inject` |
| `E04xx` | Ketidakcocokan tipe data, batas nilai literal, atau aturan `struct`/`enum`/`union` |
| `E05xx` | Perubahan variabel `const`, aturan referensi parameter `lend` / `lend mut`, dan pemanggilan `mut` |
| `E06xx` | Kelengkapan lengan `match` dan propagasi error `?` |
| `E07xx` | Konfigurasi `rotor.toml` dan proses kompilasi |
