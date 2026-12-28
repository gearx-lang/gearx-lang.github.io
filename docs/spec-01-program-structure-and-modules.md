# 1. Struktur program dan modul

- Satu **proyek** = satu folder berisi `rotor.toml` (§12.3).
- Kode sumber ada di `src/`. Satu file `.gex` yang **langsung** di `src/` = satu **modul**. Namanya (tanpa `.gex`) adalah nama modul:
  `src/uart.gex` → modul `uart`.
- **Modul bertingkat belum ada (hutang desain, D-046; RFC-005).** Berkas `.gex` di subfolder `src/`, berapa dalam pun, adalah `E0309`: modul
  bertingkat belum didukung dan direncanakan di v0.0.3, dengan hint `put the file directly in src/`. Rancangan jalur modul diputuskan oleh RFC di v0.0.3 dan tidak boleh diimplementasikan
  sebelum itu. Berkas yang bukan `.gex` di subfolder diabaikan.
- **Nama berkas modul MUST berupa identifier**: nama berkas tanpa `.gex` cocok dengan `[A-Za-z_][A-Za-z0-9_]*` (§2.1),
  bukan `_` sendirian, bukan keyword aktif (§2.2), kata cadangan penuh (§2.3), maupun `xor`, **bukan `std`** (disediakan compiler), dan **bukan nama di
  tabel nama bawaan §5.1** (termasuk `trunc` dan setiap `uN`; D-099). `new_module.gex` sah; `new-module.gex`, `my mod.gex`, `1x.gex`, `a.b.gex`, `if.gex`,
  `std.gex`, `ArithE.gex`, `trunc.gex`, dan `u8.gex` tidak. Hint untuk `std`: `std is provided by the compiler; choose another file name`; untuk nama bawaan:
  `"<name>" is a built-in name; choose another file name`, dengan nama berkas di tempat `<name>`. Setiap berkas `.gex` langsung di `src/` yang melanggar ini adalah satu `E0308`,
  dilaporkan sebelum berkas dibaca; semua pelanggar dilaporkan menurut urutan nama, lalu build berhenti. Nama berkas ditampilkan dengan
  escape bila memuat karakter yang tidak tercetak.
- `use uart;` membuat nama `uart` tersedia. Item dipakai sebagai `uart.put(...)`.
  - Tidak ada wildcard (`use uart.*`).
  - Tidak ada alias. Dua `use` dengan segmen terakhir sama dalam satu file = error.
  - `use` hanya boleh di bagian atas file, sebelum deklarasi lain.
- Hanya item `pub` yang bisa dipakai dari modul lain (§4).
- **Siklus import dilarang** (A memakai B, B memakai A, langsung atau tidak langsung).
- Urutan deklarasi di dalam file **bebas**. Fungsi boleh dipanggil sebelum didefinisikan.
- Modul `std` dan `std.testing` disediakan compiler (§12.1) dan tetap harus di-`use` secara eksplisit.
- Rujukan ke modul yang tidak di-`use` = `E0307`. Satu `use` yang hilang dilaporkan sekali per file (§16).
- Semua file `.gex` di `src/` dikompilasi, juga yang tidak di-`use`; kesalahan di modul yang tidak terpakai tetap dilaporkan.
- Nama bawaan bahasa yang selalu tersedia tanpa `use`: tipe primitif (§3.1), `ArithE`, `IndexE` (§11.2),
  dan fungsi bawaan `widen`, `narrow`, `wrap`, `bitcast`, `len`. Daftar lengkapnya satu tabel di §5.1.
