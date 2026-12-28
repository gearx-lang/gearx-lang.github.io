# DevLog Gear-X

Catatan perubahan bahasa dan compiler Gear-X dari waktu ke waktu.

## Beta Release v0.0.1

### 2 Desember 2026

- Error untuk byte non-UTF-8 pada literal karakter kini dilaporkan di awal literal, sama seperti error literal karakter lainnya.

### 30 November 2026

- Pemeriksaan isi string, literal karakter, dan komentar diperketat. Error escape kini dilaporkan tepat di posisi `\`, dan baris baru setelah `\` langsung mengakhiri string.
- Karakter arah teks (bidirectional) di dalam string dan komentar ditangani dengan aman sesuai perlindungan CVE-2021-42574.

### 27 November 2026

- Karakter arah teks mentah di string dan komentar kini ditolak dengan error `E0101`.
- Indeks `u64` tidak pernah dianggap aman tanpa pengecekan, dan indeks non-literal dianggap bisa tumpang tindih dengan indeks lain.
- Konfigurasi build diperketat: segmen `build.out` yang diawali `-` atau `@` ditolak, dan jalur berkas ke compiler sistem harus relatif atau absolut yang valid.
- Program yang dihentikan oleh sinyal kini melaporkan kode keluar 128 + nomor sinyal, bukan 255.

### 26 November 2026

- Hint error `E0410` untuk literal `usize` hanya muncul bila nilainya muat di `u64`; nilai negatif dan nilai di atas `18446744073709551615` tidak lagi diberi hint yang menyesatkan.
- Teks hint untuk operan bertipe campuran pada `E0412` disesuaikan agar sesuai dengan perilaku compiler.

### 25 November 2026

- Literal integer bertipe `f32` atau `f64` kini dibulatkan dengan benar berapa pun panjangnya, dan nilai yang menjadi tak hingga dilaporkan sebagai `E0410`.
- Pembulatan literal float langsung dilakukan ke tipe tujuan tanpa pembulatan ganda.
- Operasi `usize` di dalam `immune` tidak lagi dihitung dengan lebar 64 bit dan operasi yang bergantung pada lebar ditolak dengan `E0440`.
- Hint untuk operasi aritmetika dan overflow dibuat lebih tepat sesuai tipe operan.

### 24 November 2026

- Literal `usize` wajib muat dalam 32 bit; nilai yang lebih besar ditolak dengan `E0410` dan saran memakai `u64`.
- Literal float yang meluap atau berubah menjadi nol setelah dibulatkan ditolak dengan `E0410`, termasuk di dalam `immune`.
- Hint konversi untuk operan bertipe campuran kini menyebut fungsi konversi yang benar untuk operan kiri lalu kanan.
- Operator aritmetika saturasi dan checked pada `usize` maupun float, serta beberapa konversi sempit dari float, untuk sementara ditolak dengan `E0290` sampai rilis berikutnya.

### 23 November 2026

- Hint konversi pada `E0412` kini hanya muncul untuk bool, enum, struct, dan union.
- Penggunaan `wrap` dan `bitcast` dengan float, serta `narrow` untuk kasus yang tidak didukung, dilaporkan dengan `E0412`; konversi ke tipe yang sama memakai `E0450`.
- Pesan error untuk `#[blueprint]` diperbaiki menjadi belum tersedia, bukan tidak tersedia di v0.1.
- Nama tipe integer hanya menerima ejaan baku; nama seperti `u08` ditolak dengan saran ejaan yang benar.
- Pesan error untuk `return error`, nama modul bawaan, dan varian error yang tidak dikenal dibuat lebih jelas.

### 22 November 2026

- Nama modul `std` dan nama bawaan yang bentrok kini dilaporkan dengan `E0308` beserta hint.
- Hint pada `E0105` tidak lagi mengarahkan pengguna ke `#[blueprint]`.
- Binding dengan tipe yang salah pada `return error e;` dilaporkan sebagai `E0620`.
- Varian sumber ganda pada `surface` dilaporkan sebagai `E0611`, `#[sail]` ditolak dengan `E0290`, dan `#!` hanya menghasilkan satu error.
- Hint untuk error build `E0706` kini menyebut kemungkinan bug compiler atau batasan compiler sistem.

### 21 November 2026

- Bahasa dirapikan: `pub` menjadi keyword baru dan visibilitas default menjadi privat.
- `ok` dan `err` tidak lagi menjadi keyword; nama tersebut kini bisa dipakai sebagai nama biasa.
- `#[blueprint]` dibatasi untuk domain memori saja.
- Fungsi utama wajib ditulis sebagai `pub fn main`.
- Fungsi konversi `wrap` menggantikan `trunc`.
- Aturan visibilitas field, varian, error set, dan konstruksi lintas modul diperjelas, termasuk kode error `E0201`, `E0305`, `E0503`, `E0613`, dan `E0705`.
- Seluruh contoh kode disesuaikan dengan aturan baru.

### 19 November 2026

- Dokumen spesifikasi bahasa dirapikan dan nama berkasnya disederhanakan.
- Aturan `immune` diperjelas, termasuk jaminan memori read-only dan penggunaan di dalam fungsi.
- `const` hanya boleh digunakan di dalam fungsi; `const` di tingkat atas ditolak dengan `E0201`.
- Penanganan `match` untuk hasil `T ? E` diperjelas, dan varian error yang tidak dikenal kini dilaporkan sebagai `E0425`.
- Set error bawaan mendapat aturan yang lebih tegas, termasuk penolakan `[]E` dengan `E0427`.

### Sejarah awal bahasa (v1 sampai v8.5)

- **v8.5** — Keyword `Inject` menggantikan `Injct`. Error set buatan pengguna dirinci, termasuk aturan konstruksi lintas modul, payload error, dan pola varian error.
- **v8.4** — Union dirinci: pemeriksaan rekursi, konstruksi lintas modul, aturan `immune` dan `Inject`, serta penolakan `void`/`never` di field dan payload error.
- **v8.3** — `E0102` untuk operator polos dideteksi oleh checker.
- **v8.2** — Empat fungsi konversi lebar ditetapkan: `widen`, `narrow`, `trunc`, dan `bitcast`. `usize` sah di target 32 dan 64 bit.
- **v8.1** — Urutan evaluasi place referensi dan assignment diperjelas; konstruksi union menuntut tipe argumen yang persis.
- **v8** — Enum dirinci, nilai enum menjadi konstanta `immune`, `Inject` untuk enum, dan aturan arm `match` diseragamkan.
- **v7** — Method melalui blok `Inject`, keyword `self`, pemanggilan method, aturan akses referensi penerima, dan kode error baru.
- **v6.1** — Perapian editorial untuk nama `void` dan `never`.
- **v6** — Struct di v0.0.2: enkapsulasi field, assignment field, `immune` bertipe struct, dan larangan nama field tertentu.
- **v5** — Modul hanya langsung di `src/`, aturan direktori keluaran, sumber harus berkas biasa, penolakan symlink, dan batas kedalaman bersarang 128.
- **v4.1** — Aturan nama berkas modul.
- **v4** — Sigil domain `#[...]` menggantikan `^[blueprint]`, XOR menjadi operator `^`, dan operator `&`, `|`, `^` tidak boleh dicampur tanpa tanda kurung.
- **v3.2 dan v3.1** — Penyesuaian kecil pada tabel dan koreksi beberapa kalimat spesifikasi.
