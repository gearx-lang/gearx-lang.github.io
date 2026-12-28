# 16. Diagnostik

- Setiap kesalahan di program dilaporkan tepat satu kali, dengan satu kode error. Diagnostik yang hanya akibat dari
  kesalahan lain tidak dicetak.
- **Batas kedalaman bersarang: 128** (`E0233`; RFC-005). Kedalaman di satu titik adalah jumlah blok `{ }`, kurung `( )`, kurung siku `[ ]`, dan operator prefiks
  `not`, `-`, `~` yang saling berisi di titik itu; badan fungsi atau test adalah tingkat 1. Konstruksi yang melewati 128 adalah satu `E0233` di titik pertama
  yang melewati, tanpa diagnostik turunan; tahap sintaks untuk berkas itu berhenti. Rantai `else if` dan rantai operator biner datar tidak menambah kedalaman.
- Compiler bekerja dalam tahap berurutan: (0) **nama dan lokasi berkas modul** (`E0308`, `E0309`, §1; sebelum satu berkas pun dibaca; semua pelanggar dilaporkan
  menurut urutan jalur, lalu build berhenti), (1) leksikal, (2) sintaks, (3) **modul dan nama top-level** (`use`, siklus import,
  duplikat dan visibilitas: `E0303`–`E0306`; `E0301` dan `E0302` dipensiunkan oleh RFC-014), (4) **nama di dalam ekspresi, tipe, dan aturan semantik** (satu tahap, termasuk
  `E0307`, `E0312`, kode struct `E0421`–`E0424` dan `E0432`, kode deklarasi `E0426` dan `E0427`, serta `E0305` untuk field privat), lalu (5) entry point (§11.6). Tahap pertama yang menemukan error adalah tahap terakhir yang dijalankan. Contoh:
  `use nope;` (`E0303`, tahap 3) dan `immune X: u8 = 256;` (`E0410`, tahap 4) di file yang sama hanya menghasilkan
  `E0303`. Di dalam tahap 4, setiap statement punya batas sendiri (butir berikut) dan `use` yang hilang dilaporkan sekali per
  file.
- Dalam satu item top-level dilaporkan paling banyak satu error sintaks. Dalam satu statement dilaporkan paling banyak
  satu error tipe atau semantik; statement di dalam blok sebuah statement punya batas sendiri.
- Ekspresi yang kesalahannya sudah dilaporkan tidak menimbulkan error lagi di tempat ia dipakai.
- Modul yang dipakai tanpa `use` dilaporkan sekali per file, di rujukan pertama.
- Akibatnya, dua kesalahan yang terpisah tapi berada di statement atau item yang sama baru dilaporkan setelah yang
  pertama diperbaiki.
- **Peringatan.** Selain error, rotor menulis peringatan berbentuk `warning[Wxxxx]` (saat ini hanya `W0701` dan `W0702` untuk `cflags`,
  §12.3). Peringatan tidak menghentikan build, tidak mengubah kode keluar, dan bukan kesalahan dalam aturan "setiap kesalahan dilaporkan tepat satu
  kali". Format sama dengan error, dengan kata `warning`.
