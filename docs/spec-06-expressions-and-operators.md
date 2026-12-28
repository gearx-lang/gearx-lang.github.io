# 6. Ekspresi dan operator

## 6.1 Prinsip

> Operasi yang bisa gagal tidak punya bentuk polos. Niatnya wajib ditulis.

- Kedua operand operator biner **MUST** bertipe identik (`E0412`). Tidak ada promosi tipe.
  Untuk operator aritmetika dan bitwise pesannya `cannot operate on u16 and u8 without explicit conversion`. Hint-nya menyebut fungsi konversi
  yang sah (§7) untuk operand kiri ke tipe operand kanan, urut `widen`, `narrow`, `wrap`, `bitcast`, ditulis dengan teks operand itu: dengan
  `a: u16` dan `b: u8`, `a +% b` memberi `use narrow(a) or wrap(a)`; dengan `a: u8` dan `b: u16`, `use widen(a)`. Bila tidak ada fungsi yang sah
  untuk operand kiri, operand kanan ke tipe operand kiri (`a: f64`, `b: f32`, `a +~ b` → `use widen(b)`). Bila tidak ada di kedua sisi (`i64` dan
  `f64`), tanpa hint. Bentuk yang belum tersedia (`narrow` dari float, D-105 (1)) tidak disebut).
  Teks operand ditulis seperti di hint lain yang menyebut ekspresi: nama, literal, akses field, dan kurung apa adanya; panggilan sebagai
  teks yang dipanggil diikuti `(...)` (`g() +% b` → `use narrow(g(...)) or wrap(g(...))`); ekspresi lain sebagai `expression`
  (`~w +% b` → `use narrow(expression) or wrap(expression)`). Teks sumber lengkap untuk hint-hint itu dijadwalkan v0.0.3.
- Hasil operator aritmetika bertipe sama dengan operand-nya.
- **Perilaku tidak bergantung pada mode build.**

## 6.2 Aritmetika integer (semua `uN`, `iN`, `usize`)

| Operator | Arti | Tipe hasil |
|---|---|---|
| `a +% b`, `-%`, `*%` | Wrap modulo 2^N | `T` |
| `a +| b`, `-|`, `*|` | Saturasi ke batas min/max tipe | `T` |
| `a +? b`, `-?`, `*?` | Checked | `T ? ArithE` (`Overflow`) |
| `a /? b` | Bagi, dibulatkan **ke arah nol** | `T ? ArithE` (`DivZero`; `Overflow` untuk `MIN /? -1`) |
| `a %? b` | Sisa bagi; tandanya mengikuti `a` | `T ? ArithE` (`DivZero`; `Overflow` untuk `MIN %? -1`) |

- `/` dan `%` tidak punya bentuk wrap atau saturasi.
- Untuk `uN` dengan N bukan 8/16/32/64, batasnya adalah 0 dan 2^N − 1.
- Saturasi `+|` `-|` `*|` pada `usize` **belum tersedia** sampai `usize` disertifikasi (v0.0.4): `E0290`
  `saturating operator '+|' on usize is not available yet`, hint `use '+?' (checked) or '+%' (wrap)`.

## 6.3 Aritmetika float (`f32`, `f64`)

| Operator | Arti | Tipe hasil |
|---|---|---|
| `a +~ b`, `-~`, `*~`, `/~` | IEEE 754 mentah, hasil boleh `inf` / `NaN` | `T` |
| `a +? b`, `-?`, `*?`, `/?` | Hasil wajib finite | `T ? ArithE` (`NotFinite`) |

- Pembulatan: round-to-nearest-even. Tidak ada mode lain di v0.1.
- **Tanpa penggabungan).** Setiap operasi float dibulatkan sendiri ke tipenya. Dua operasi tidak pernah digabung menjadi satu pembulatan
  (contraction, misalnya FMA untuk `a *~ b +~ c`), baik saat kompilasi (nilai `immune`) maupun saat jalan. Jaminan ini berlaku dengan flag yang dijamin
  §12.3; flag yang bisa melanggarnya diberi peringatan `W0701`.
- `%?` pada float = `E0415`.
- Operator tercek `+?` `-?` `*?` `/?` pada float **belum tersedia** sampai float disertifikasi (v0.0.4): `E0290`
  `checked operator '+?' on f64 is not available yet`, hint `use '+~' (IEEE arithmetic)` (operator mentah yang sepadan; D-105).
  Arti di tabel di atas berlaku sejak v0.0.4.

## 6.4 Bitwise dan shift

| Operator | Berlaku untuk | Arti |
|---|---|---|
| `a & b`, `a | b`, `a ^ b` | Integer (signed dan unsigned) | AND / OR / XOR per bit |
| `~a` | Integer | NOT per bit |
| `a << n`, `a >> n` | **Unsigned saja** (`E0416` untuk signed) | Shift; bit yang keluar dibuang, bit yang masuk 0 |

**Tipe jumlah shift `n`** (`E0417` kalau dilanggar):

| Tipe `a` | Tipe `n` yang diterima |
|---|---|
| `u8` | `u3` |
| `u16` | `u4` |
| `u32` | `u5` |
| `u64` | `u6` |
| `uN` lainnya, `usize` | Literal konstan dengan nilai < N (untuk `usize`: < 32) |

Dengan aturan ini, shift dengan jumlah melebihi lebar tipe **mustahil secara tipe**.

**Satu cara untuk satu hal.** XOR hanya `^` (tidak ada keyword `xor`, `E0108`). NOT bit hanya `~a`; `^a` prefix = `E0232`. Tidak ada
operator AND-NOT: tulis `a & ~b` (`a &^ b` = `E0107`).

**Tidak boleh dicampur (`E0523`).** `&`, `|`, `^` yang bersebelahan tanpa tanda kurung harus satu jenis. `a & b & c` sah; `a & b | c`
ditolak, `(a & b) | c` diterima. Satu diagnostik per rantai, di operator pertama yang jenisnya berbeda dari operator pertama rantai.
Operator di luar keluarga ini boleh bercampur: `a & b << 1` berarti `a & (b << 1)`, dan `a ^ b == c` berarti `(a ^ b) == c`. `and` dan
`or` tidak terpengaruh (§6.5, `E0521`).

## 6.5 Logika

| Operator | Berlaku untuk |
|---|---|
| `a and b`, `a or b` | `bool`, short-circuit |
| `not a` | `bool` |

- Operand kanan `and` / `or` **MUST NOT** berisi pemanggilan fungsi (`E0520`). Pemanggilan di sini adalah setiap bentuk `nama(...)`: fungsi user
  dan `std`, `len`, fungsi konversi (`widen`, `narrow`, `wrap`, `bitcast`), dan konstruksi union berdata `U.V(e)`, walaupun tidak punya efek samping.
  Nilai enum dan varian union tanpa data (`U.V`) bukan pemanggilan.
  Kalau perlu efek samping, tulis dengan `if`.
- `and` dan `or` **MUST NOT** dicampur tanpa tanda kurung (`E0521`): `a and b or c` ditolak, `(a and b) or c` diterima.
- Tidak ada truthiness: `if x` dengan `x` bukan `bool` = `E0413`.

## 6.6 Perbandingan

- `==` `!=` untuk: integer, float, `bool`, enum. **Tidak** untuk struct, union, array, slice, error (`E0414`).
- `<` `<=` `>` `>=` untuk: integer dan float.
- Float mengikuti IEEE: `NaN == NaN` adalah `false`.
- Perbandingan **tidak bisa dirantai**: `a < b < c` = `E0522`.

## 6.7 Unary

| Operator | Berlaku untuk | Tipe hasil |
|---|---|---|
| `-?x` | Signed integer, float | `T ? ArithE` (`Overflow` untuk `-?MIN`; float `NaN` → `NotFinite`) |
| `-%x` | Integer | `T` (wrap; `-%MIN == MIN`; unsigned: 2^N − x) |
| `~x` | Integer | `T` |
| `not x` | `bool` | `bool` |

Tidak ada `-x` polos (kecuali literal negatif §2.5) dan tidak ada `+x`.

`-?x` pada float **belum tersedia** sampai float disertifikasi (v0.0.4): `E0290` `checked negation '-?' on f64 is not available yet`,
tanpa hint.

## 6.8 Pengetikan literal dari konteks

**Literal** angka, string, array literal, **dan konversi `widen`/`narrow`/`wrap`/`bitcast`** mendapat tipe dari:

1. Anotasi binding: `const x: u16 = 5;`
2. Tipe parameter saat dipanggil: `f(5)` dengan `f(a: u8)`.
3. Tipe kembalian fungsi: `return 5;`
4. Operand lain di operator biner yang tipenya sudah diketahui, di sisi mana pun: `x +% 1` dan `1 +% x` dengan
   `x: u32` → `1: u32`; `0 == x` dengan `x: u16` → `0: u16`. Kalau kedua operand literal, tidak ada konteks (`E0403`).
   Untuk shift, operand kiri mendapat tipe dari konteks luar, dan operand kanan dari tabel §6.4.
   Aturan ini berlaku untuk konversi di **kedua sisi** operator biner, termasuk perbandingan: `wrap(x) == b` dan
   `b == wrap(x)` sama-sama sah bila `b` bertipe jelas. Kalau tidak ada konteks dari sisi mana pun: `E0403`.
5. Tipe field di struct literal, tipe elemen di array literal, tipe varian di konstruksi union.

Kalau tidak ada konteks: `E0403`. Tidak ada tipe default seperti `i32` di C.

Literal karakter selalu `u8` (§2.5); tipe dari konteks berarti konversi implisit. `const c: u16 = widen('a');`

## 6.9 Presedensi (tinggi → rendah)

| Tingkat | Operator | Asosiasi |
|---|---|---|
| 1 | Postfix: panggil `()`, field `.`, indeks `[]`, `?`, `?(S)` | Kiri |
| 2 | Prefix: `-?` `-%` `~` `not` | Kanan |
| 3 | `*% *| *? *~ /? %? /~` | Kiri |
| 4 | `+% +| +? +~ -% -| -? -~` | Kiri |
| 5 | `<< >>` | Kiri |
| 6 | `&` | Kiri |
| 7 | `^` | Kiri |
| 8 | `|` | Kiri |
| 9 | `== != < <= > >=` | Tidak berasosiasi |
| 10 | `and` | Kiri |
| 11 | `or` | Kiri |

Akibat penting: `?` mengikat lebih kuat dari operator biner. `a +? b?` berarti `a +? (b?)`, yang error
karena `b` bukan hasil (`E0601`). **Tulis `(a +? b)?`.**

`&` lebih kuat dari perbandingan (seperti Go dan Rust, berbeda dari C): `x & 1 == 1` berarti `(x & 1) == 1`. Hal yang sama berlaku untuk `^`
dan `|`.

Karena `&`, `^`, dan `|` tidak boleh dicampur tanpa tanda kurung (`E0523`, §6.4), tingkat 6, 7, dan 8 hanya menentukan hubungan terhadap
operator lain (shift, aritmetika, perbandingan), bukan hubungan di antara ketiganya.

## 6.10 Ekspresi lain

| Bentuk | Arti |
|---|---|
| `f(a, lend b, lend mut c)` | Panggilan fungsi (§9 untuk `lend`) |
| `s.field` | Akses field struct |
| `o.f(a)`, `mut o.f(a)`, `T.f(a)` | Pemanggilan fungsi milik tipe (§4.7): penerima `self: lend`, penerima `self: lend mut`, tanpa penerima |
| `T { f: e, ... }` | Struct literal. **Semua** field wajib tepat sekali (`E0430`). Tidak ada nilai default. Field dievaluasi menurut urutan tulis (§6.11). Literal berfield privat hanya di modul pemilik (`E0432`, §4.2) |
| `[a, b, c]` | Array literal. Jumlah elemen wajib sama dengan `N` dari konteks (`E0431`) |
| `U.V(e)`, `U.V`, `m.U.V(e)`, `m.U.V` | Konstruksi union; `m.U.V` untuk union `pub` dari modul `m` |
| `E.V`, `m.E.V` (enum) | Nilai enum; `m.E.V` untuk enum `pub` dari modul `m` |
| `if c { e1 } else { e2 }` | If-ekspresi (§10.4) |
| `match x { ... }` | Match-ekspresi (§10.6) |

Struct literal **MUST NOT** muncul di kondisi `if`/`while` atau subjek `match` (`E0230`), di mana pun di dalamnya, kecuali di dalam `( )`, `[ ]`, atau
argumen panggilan): `if (P { x: 3 }).x == 3 { }` dan `if f(P { x: 3 }) { }` sah, `if P { x: 3 }.x == 3 { }` = `E0230`.

## 6.11 Urutan evaluasi

- Ekspresi dievaluasi dari kiri ke kanan, sesuai urutan baca: operand kiri sebelum operand kanan, argumen pemanggilan
  dari kiri ke kanan, dan subekspresi sebelum ekspresi yang memuatnya.
- Ruas kanan `and` / `or` hanya dievaluasi kalau hasilnya belum ditentukan ruas kiri. Dari cabang `if`-ekspresi, hanya
  cabang yang terpilih yang dievaluasi.
- Kalau operand `?` gagal, evaluasi berhenti di titik itu dan errornya diteruskan: efek yang terjadi sebelum titik itu
  sudah terjadi, yang sesudahnya tidak.
- Batas range `for` dievaluasi tepat sekali, `start` lalu `end`, sebelum iterasi pertama.
