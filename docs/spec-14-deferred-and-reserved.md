# 14. Ditunda dan dicadangkan

| Fitur | Status | Catatan |
|---|---|---|
| `#[blueprint]` dan blueprint penuh (`pg`, `layout`, `map`, `mmio`) | RFC blueprint (v0.0.6), lalu v0.2+ | Seluruh `#[blueprint]` ditolak `E0290` di v0.1; `surface` item top-level (§11.5). Kata memori kontekstual di dalam `#[blueprint]` (§2.3). Blueprint adalah tempat manajemen memori diimplementasikan (dokumen identitas proyek §3) |
| `collect` | Ditunda | Representasi slot error kosong belum diputuskan |
| Pemeriksa kepemilikan dan model kepemilikan memori | Tidak direncanakan | Gear-X tidak punya model memori bawaan (dokumen identitas proyek §3). Pemeriksaan tambahan hanya masuk lewat RFC yang disetujui pemilik |
| `lend` sebagai nilai kembalian | Ditunda | Butuh RFC yang disetujui pemilik: `lend` adalah aturan akses parameter (§9), bukan pengatur umur memori |
| Kata `ownership`, `own`, `linear`, `copy`, `move` | Dibebaskan | Nama biasa; bukan model memori. Kata kunci model memori kelak wajib kontekstual di dalam `#[blueprint]` (§2.3) |
| `?[cleanup]` | Ditunda | Butuh tipe linear; arti `linear` belum diputuskan, jadi jadwalnya belum pasti |
| `sail` / `anchor` / `row` / `cancel` (async) | Ditunda | Cadangan penuh (§2.3); arah async belum diputuskan (bisa paket pihak ketiga) |
| Domain `#[cpu]`, `#[os]` | v0.2+ | Satu sigil `#[...]` untuk semua domain; `@` tidak dipakai. Ditolak `E0290`. `asm` kontekstual di dalam `#[cpu]`. Domain `gpu` dihapus dari rencana |
| Generik, `Opt(T)` | v0.2+ | Di v0.1, tulis union sendiri |
| `budget`, `range` type, `secret`, `declassify` | v0.2+ | Cadangan penuh (§2.3) |
| `acute` | Ditunda | Definisi belum ada |
| FFI ke bahasa eksternal, `printf` | v0.2+ | `printf` hanya lewat blueprint, kalau nanti diizinkan |
| Library pihak ketiga dengan blueprint sendiri (aturan T1–T6) | v0.2+ | |
| `rotor expand` | v0.2+ | Untuk `sail` |
| Layout memori struct yang dijamin | v0.2+ | Lewat `layout` |
| `align(N)` pada struct | v0.0.3 | Sintaks dikenali sejak v0.0.2 dan ditolak dengan `E0290`; implementasi lewat atribut perataan target. Compiler tidak pernah mengurutkan ulang field; `packed` hanya di blueprint |
| Array di field struct, varian union, tipe `immune`, dan payload error | v0.0.3 | Ditolak `E0424` di v0.0.2 |
| Meminjam payload union di `match` (mis. `match lend c`) | v0.0.3 | Belum ada; ikatan arm adalah salinan, juga untuk payload error |
| Nilai error sebagai nilai penuh (field, kembalian `-> E`, `const`/`var`, `immune`) | Lewat RFC | Ditolak `E0427` di v0.1 |
| Pola dengan nilai literal (`Set(5) =>`, `NotFound { id: 5 } =>`) | Lewat RFC | `E0201` dengan hint |
| `Inject` untuk set error; target `surface` berpayload; mencetak payload di keluaran `main` | Lewat RFC | `E0313`, `E0632`, nama saja |
| Blok `Obey` | v0.0.6 (RFC blueprint) | Arah di D-074; `Obey` dicadangkan (§2.3). Method lewat `Inject` masuk dengan RFC-007 (§4.7) |
