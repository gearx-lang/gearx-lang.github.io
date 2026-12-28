# 3. Tipe

## 3.1 Primitif

| Tipe | Arti |
|---|---|
| `u8 u16 u32 u64` | Unsigned standar |
| `u1` … `u64` | Unsigned **lebar sembarang** N bit (1 ≤ N ≤ 64). `u8` dll. adalah kasus khususnya. Hanya **ejaan baku** yang menjadi tipe: N desimal tanpa nol di depan. `u08`, `u0064`, `u0`, `u65`, dan `i08` adalah nama biasa; di posisi tipe = `E0401`, dengan hint ejaan baku yang sesuai bila ada (`write u8` untuk `u08`, `write u64` untuk `u0064`, `write i8` untuk `i08`; `u0` dan `u65` tanpa hint) |
| `i8 i16 i32 i64` | Signed two's complement. Lebar sembarang untuk signed **tidak ada** |
| `usize` | Unsigned selebar pointer target (32 atau 64 bit). Tipe tersendiri, bukan alias |
| `f32 f64` | IEEE 754 binary32 / binary64 |
| `bool` | `true` / `false`, bukan angka |
| `void` | Tidak ada nilai (kembalian fungsi, varian union tanpa data) |
| `never` | Tidak pernah menghasilkan nilai (fungsi yang selalu `panic` atau `loop` tanpa akhir) |

**Tipe tanpa nilai.** `void` dan `never` tidak punya nilai, jadi **MUST NOT** menjadi tipe sesuatu yang menyimpan nilai (`E0426`):
binding `const` dan `var` (tipe ditulis atau disimpulkan dari nilainya, `const x = nothing();`; §5.1), parameter, termasuk `lend` dan `lend mut` (§4.1),
`immune` (§4.6), elemen array `[N]T` di mana pun tipe itu ditulis (§8.1), elemen slice `[]T` (§8.3), field struct dan field payload error (§4.2, §4.5),
dan varian union `never` (§4.4). `void` tetap sah sebagai tipe kembalian dan sebagai varian union tanpa data; `never` sebagai tipe kembalian.
`E0426` adalah error tipe deklarasi: ia diperiksa bersama tipe lain di deklarasi itu, dan deklarasi yang mendapatkannya tidak melaporkan error lain
(nilai binding atau `immune`); pemakaian parameter atau binding seperti itu tidak menimbulkan error lanjutan (§16).
"Dicek lebih dulu" berarti lebih dulu daripada **nilai**: nilai binding atau `immune` yang deklarasinya mendapat `E0426` tidak diperiksa, juga nama yang
tidak dikenal (`E0307`), kecuali operator polos (`E0102` tetap dilaporkan, D-085). Error lain pada deklarasi itu sendiri didahulukan dan deklarasinya
tidak mendapat `E0426`: nama yang menutupi item modul (`E0503`), slice di tempat terlarang (`E0530`), dan tipe privat di tanda tangan `pub` (`E0312`).
Parameter yang namanya `E0503` mendapat `E0503` dan `E0426` bersama, seperti `E0503` dan `E0401`.

## 3.2 Komposit

| Bentuk | Arti |
|---|---|
| `[N]T` | Array ukuran tetap. `N` literal integer ≥ 1 |
| `[]T` | Slice: view **read-only** ke array. Penggunaannya dibatasi (§8.3) |
| `struct` | Kumpulan field bernama |
| `enum` | Pilihan tanpa data |
| `union` | Pilihan dengan data (tagged union) |
| `error` | Set error (§11) |

## 3.3 Kesamaan tipe

- Dua tipe sama **hanya kalau identik**. `u8` ≠ `u16`, `u32` ≠ `usize`, `u64` ≠ `usize`.
- Tipe bernama sama hanya dengan dirinya sendiri, meskipun isinya identik.
- Satu-satunya pengecualian: ekspresi bertipe `never` diterima di posisi yang tipenya sudah ditentukan dari luar ekspresi itu, karena tidak pernah
  menghasilkan nilai: nilai binding bertipe, argumen fungsi, `return`, elemen literal array, nilai field, sisi kanan assignment, syarat `if` dan
  `while`, batas `for`, operand `not`, operand kiri `and` dan `or`, indeks, batas slice, jumlah shift (`<<`, `>>`), cabang if-ekspresi, dan lengan
  match-ekspresi. Di posisi yang memakai tipe ekspresi itu untuk menentukan tipe atau arti lain, `never` ditolak seperti tipe lain yang tidak cocok
  (`E0412`): operand operator aritmetika, bitwise, perbandingan, dan negasi, operand kiri shift, subjek `match`, akses field, argumen `len`, dan
  argumen fungsi konversi (`widen`, `narrow`, `wrap`, `bitcast`). Operand kanan `and` dan `or` tunduk pada aturan pemanggilan fungsi (`E0520`, §6.5),
  apa pun tipenya.

## 3.4 Layout memori

Layout memori struct, union, dan enum di v0.1 **tidak dijamin**. Fitur `layout` (blueprint) ditunda.
