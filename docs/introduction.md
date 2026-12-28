# Pengantar

> [!WARNING]
> **Gear-X masih dalam tahap pra-alpha awal (early pre-alpha).** Bahasa, compiler (`rotor`), dan standard library akan banyak berubah, tanpa jaminan kompatibilitas mundur sebelum 1.0. Pemeriksaan kepemilikan dan memori masih memiliki celah yang diketahui, kriptografi dan TLS belum diaudit, serta pengerasan keamanan dan performa belum matang. Jangan gunakan Gear-X di produksi atau untuk sistem yang kritis terhadap keamanan untuk saat ini.

[!HELP] Menemukan masalah? [Bantu kami di GitHub](https://github.com).

**Gear-X adalah bahasa pemrograman sistem serba guna yang dirancang untuk bisa diaudit.** Tidak ada allocator tersembunyi: biaya, kegagalan, alokasi, dan perilaku program harus bisa dibaca dari kode sumber dan didaftar oleh alat.

## Bahasa yang eksplisit

- **Aritmatika.** Tidak ada `+` polos untuk integer; pilih `+%` (wrap), `+|` (saturasi), atau `+?` (checked). Operator lain mengikuti pola yang sama.
- **Konversi.** Tidak ada konversi implisit. Integer dikonversi dengan `widen`, `narrow`, `wrap`, atau `bitcast`.
- **Error.** Fungsi yang bisa gagal menuliskannya di tipe kembali (`T ? E`). Error ditangani atau diteruskan dengan `?`; `match` wajib lengkap.
- **Visibilitas dan mutasi.** Item serta field privat secara default; `pub` membukanya. Binding `var` dapat diubah, `const` tidak. Method dengan penerima `lend mut` wajib dipanggil dengan awalan `mut`.
- **Tipe komposit.** `struct`, `enum`, dan `union` dengan field eksplisit; method dikelompokkan dalam blok `Inject: Tipe { ... }`.
- **Kontrol alur.** `if`/`else`, `loop`, `while`, `for`, `match`, label, `break`, `continue`, `return`, dan `panic`.
- **Konstanta.** `const` dan `var` untuk binding lokal, serta `immune` untuk konstanta top-level yang dihitung saat kompilasi.

## Model memori dan keamanan

Gear-X tidak memiliki model memori bawaan. Tidak ada GC, reference counting otomatis, allocator global tersembunyi, atau pemeriksa kepemilikan bawaan. Dalam spec v0.1, kode `fn` hanya memakai stack dan penyimpanan statis, dan kode bisnis tidak diberi akses memori global. Pengelolaan memori oleh programmer dirancang sebagai kebijakan blueprint yang eksplisit; fitur ini belum tersedia di compiler v0.0.2.

`lend` dan `lend mut` adalah aturan akses parameter, bukan model kepemilikan atau referensi yang bisa disimpan:

- `x: T` — nilai disalin.
- `x: lend T` — akses baca selama pemanggilan.
- `x: lend mut T` — akses tulis selama pemanggilan.

Referensi parameter berakhir saat fungsi kembali: `lend` tidak boleh muncul di field, binding lokal, atau tipe kembali (`E0555`). Compiler memeriksa kecocokan mode dan tumpang tindih tempat dalam satu pemanggilan (`E0550`–`E0554`), bukan umur objek.

Jaminan compiler: dalam kode `fn`, overflow, konversi, indeks, dan error tidak terjadi tanpa ditulis. Gear-X tidak menjanjikan keamanan memori seperti bahasa dengan pemeriksa kepemilikan bawaan; batas klaimnya dinyatakan di spesifikasi.

## Cakupan dokumentasi

Situs ini mendokumentasikan compiler `rotor` v0.0.2; spesifikasi bahasa lengkap tersedia di repositori (`docs/spec/spec.md`) dengan status v0.1 draft. Fitur yang belum tersedia di compiler v0.0.2 tidak boleh dianggap ada hanya karena disebut dalam spesifikasi.

- **Getting Started** — [Installation](install.md) untuk menyiapkan compiler, lalu [Hello World](hello-world.md) untuk membuat proyek pertama.
- **Gear-X Learning Guide** — panduan belajar bertahap dari proyek pertama hingga `struct`, referensi parameter (`lend`), method (`Inject`), dan `enum`.
- **Language Fundamentals** — rincian tipe data, literal, operator, konversi, kontrol alur, error, dan output standar.
- **Struct, Referensi (lend), Method (Inject), dan Enum** — rincian tipe komposit, kepemilikan nilai, referensi, method, dan `enum`.
- **[Panduan Diagnostik & Dukungan](diagnostics-and-support-guide.md)** — cara membaca pesan error dan dukungan yang tersedia.
