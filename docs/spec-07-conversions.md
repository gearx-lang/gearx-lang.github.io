# 7. Konversi

Tidak ada konversi implisit sama sekali. Hanya empat fungsi bawaan, masing-masing dengan satu arti: `widen` (pasti),
`narrow` (dicek), `wrap` (modulo 2^N), `bitcast` (pola bit sama, tanda beda). **Tipe tujuan diambil dari konteks** (§6.8); tanpa konteks: `E0403`.

| Fungsi | Sah hanya bila | Hasil |
|---|---|---|
| `widen(x)` | Semua nilai sumber pasti bisa diwakili tujuan, dan tipe berbeda | `T`, nilai sama, tidak mungkin gagal |
| `narrow(x)` | Tipe berbeda dan `widen` **tidak** sah (konversi tercek); float → integer; `f64` → `f32` (dua bentuk float belum tersedia sampai v0.0.4, `E0290`, D-105) | `T ? ArithE` |
| `wrap(x)` | Integer → integer, bit tujuan **lebih sedikit** dari bit sumber | `T`, nilai modulo 2^N (bit atas dibuang, two's complement) |
| `bitcast(x)` | Integer → integer, bit **sama**, tanda **berbeda** (`i8`↔`u8`, `i16`↔`u16`, `i32`↔`u32`, `i64`↔`u64`) | `T`, pola bit sama |

- **Partisi:** untuk setiap pasangan integer **berbeda**, tepat satu dari `widen` (pasti berhasil) atau `narrow` (dicek) yang sah untuk konversi yang mempertahankan nilai. `wrap` dan `bitcast` adalah dua bentuk tingkat bit. `narrow` berarti "dicek, bisa gagal", bukan "lebih sempit": `i16 → u64` dan `i32 → u32` juga `narrow`.
- Tipe sumber sama dengan tipe tujuan = `E0450` (konversi tidak perlu; hapus pemanggilannya), untuk tipe yang diterima fungsi itu: integer untuk keempatnya, float untuk `widen` dan `narrow`.
- Fungsi yang tidak sah untuk pasangan tipe = `E0450`; pesannya menyebut satu fungsi yang sah, mengikuti niat fungsi yang salah dipakai. Sumber atau tujuan bukan integer/float = `E0412`. Pasangan angka di luar bentuk fungsinya juga `E0412`: `wrap` dan `bitcast` dengan float di salah satu sisi (juga float yang sama di kedua sisi), dan `narrow` dengan float selain float → integer dan `f64` → `f32`. `widen` dengan float yang tidak pasti tepat = `E0450` (detail di bawah). Hint `E0412` menurut jenis tipe: `bool` `there are no conversions between bool and integers; use if or match`; enum `an enum has no numeric value; use match`; struct `a struct has no numeric value; convert its fields one by one`; union `a union has no numeric value; read it with match or build it from a variant`. Hint diambil dari jenis sumber; bila sumber bukan salah satu dari empat jenis itu, dari jenis tujuan. Jenis lain (angka, array, set error, hasil) tanpa hint.
- `bitcast` untuk `uN` dengan N selain 8/16/32/64 tidak sah: tidak ada tipe bertanda dengan lebar itu.
- **`usize`** dianggap bisa 32 **atau** 64 bit; setiap aturan di atas harus sah di **kedua** lebar, sehingga program tidak pernah sah di satu platform dan error di platform lain. `u8`/`u16`/`u32`/`uN` (N ≤ 32) → `usize` dan `usize` → `u64` = `widen`; `u64` → `usize`, `usize` → `u32`, `iN` → `usize`, `usize` → `iN` = `narrow`; `wrap` hanya bila tujuan lebih sempit di kedua lebar (`usize` → `u16`); `bitcast` dengan `usize` tidak pernah sah.

Detail `widen` (`E0450` kalau tidak sah):

- `uM → uN` jika N > M; `iM → iN` jika N > M; `uM → iN` jika N > M. Tipe sama tidak sah.
- Integer → float hanya kalau pasti tepat: lebar ≤ 24 bit → `f32`, ≤ 53 bit → `f64`
  (contoh: `i32 → f64` legal, `i64 → f64` tidak).
- `f32 → f64`.

Detail `wrap`:

- `wrap(x)` = nilai `x` modulo 2^N dalam tipe tujuan (N = lebar tujuan, lebih kecil dari lebar sumber), dibaca sebagai tipe tujuan: `wrap(300: u16)` ke `u8` = 44; `wrap(-1: i16)` ke `u8` = 255. Artinya sejalan dengan operator `+%` `-%` `*%`.
- Hasil `wrap` identik dengan Rust `as` dan Zig `@truncate`, dan dengan C untuk tujuan tak bertanda. Untuk tujuan bertanda yang lebih sempit,
  C11 §6.3.1.3p3 menyebutnya implementation-defined; Gear-X menjamin hasilnya sama di semua compiler C.
- `trunc` bukan fungsi konversi; nama itu dicadangkan (§5.1).

Detail `narrow`:

- Integer → integer: `Overflow` kalau nilai tidak muat. Contoh: `i32` → `u32` (negatif = `Overflow`), `u64` → `i64`, `i16` → `u64`.
- Float → integer: dibulatkan ke arah nol; `NotFinite` untuk `NaN`/`inf`; `Overflow` kalau di luar rentang.
- `f64 → f32`: round-to-nearest-even; `Overflow` kalau hasilnya tak hingga sementara sumbernya finite.
- Dua bentuk float di atas (float → integer, termasuk `usize`, dan `f64` → `f32`) **belum tersedia** sampai float disertifikasi (v0.0.4):
  `E0290` `narrow() from f64 to i64 is not available yet`, tanpa hint. Bentuk lain dengan float tetap seperti di atas: tipe sama
  `E0450`, pasangan di luar bentuk `E0412`.

Detail `bitcast`:

- Pola bit dipertahankan, dibaca sebagai tipe tujuan: `bitcast(-1: i8)` ke `u8` = 255; `bitcast(200: u8)` ke `i8` = -56. `bitcast` float ↔ integer belum ada (v0.0.4).
- **Pelebaran yang berganti tanda ditulis dua langkah; urutannya menyatakan arti:**
  ```gex
  const x: i8 = -1;
  const a: i16 = widen(x);
  const sign_ext: u16 = bitcast(a);   // sign-extend: 65535
  const b: u8 = bitcast(x);
  const zero_ext: u16 = widen(b);     // zero-extend: 255
  ```

Tidak ada konversi antara `bool`, enum, dan integer di v0.1, juga tidak lewat `wrap`, `narrow`, atau `bitcast`: sumber atau tujuan
`bool` = `E0412`. Gunakan `if` atau `match`.
