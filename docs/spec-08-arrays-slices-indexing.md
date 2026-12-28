# 8. Array, slice, indeks

## 8.1 Array

- `[N]T` adalah nilai biasa: di-copy saat di-assign atau dioper tanpa `lend`. Biaya copy terlihat dari tipenya.
- `len(a)` → `usize`.
- Elemen **MUST NOT** `void` atau `never`, di mana pun tipe array ditulis (parameter, binding, tipe kembalian, array bersarang): `E0426` di `[` array
  terdalam yang elemennya `void` atau `never` (§3.1). Di field struct, `E0424` (array di field) didahulukan.

## 8.2 Indeks

`a[i]` dengan `a: [N]T` atau `a: []T`. Tipe `i` **MUST** unsigned (`uN` atau `usize`) (`E0540`).

| Kondisi | Bentuk | Tipe hasil |
|---|---|---|
| `a: [N]T` dan `i` literal konstan < N | `a[i]` | `T` |
| `a: [N]T` dan tipe `i` adalah `uK` dengan 2^K ≤ N | `a[i]` | `T` |
| Lainnya (termasuk semua slice) | `a[i]?`, `a[i]?(S)`, atau subjek `match` | `T ? IndexE` |

`a[i]` tanpa `?` di luar dua kondisi pertama = `E0541`. Syarat 2^K ≤ N dihitung tepat untuk setiap lebar; untuk `u64` (2^64) syarat itu tidak pernah
terpenuhi, jadi `a[i]` dengan `i: u64` selalu butuh `?`.

**Indeks bertipe `never`** (§3.3; Q-091, D-128): indeksnya tidak pernah menghasilkan nilai, jadi pemeriksaan batas tidak pernah dijalankan. `a[i]`
bertipe `T` tanpa `?`, untuk array dan slice, juga sebagai tujuan assignment (`a[i] = v;`); `a[i]?` = `E0601`, seperti indeks yang terbukti aman.

Assignment ke elemen: `a[i] = v;` (kondisi terbukti) atau `a[i]? = v;` (checked; error diteruskan).
`a` **MUST** `var` lokal atau parameter `lend mut` (`E0502`). Slice tidak bisa di-assign.

## 8.3 Slice

Pembuatan:

| Bentuk | Tipe hasil |
|---|---|
| `a[..]` | `[]T`, selalu valid |
| `a[i..j]`, `a[i..]`, `a[..j]` | `[]T ? IndexE` (cek `i ≤ j ≤ len(a)`), wajib `?`/`?(S)` |
| String literal dengan konteks `[]u8` | `[]u8` statis |

Batas bertipe `never` (§3.3; Q-091, D-128): `a[i..j]`, `a[i..]`, dan `a[..j]` dengan salah satu batasnya bertipe `never` bertipe `[]T` tanpa `?`,
karena pemeriksaannya tidak pernah dijalankan; `?` di belakangnya = `E0601`.

Slice adalah view read-only. Supaya tidak pernah menunjuk ke memori yang sudah mati, penggunaannya dibatasi:

- `[]T` **hanya boleh** muncul sebagai: tipe parameter, tipe `const` lokal, dan sumber `for ... in` (`E0530`).
- `[]T` **MUST NOT** menjadi: tipe `var`, tipe kembalian, field struct/union/error, elemen array, tipe `immune`.
- `const` slice lokal yang dibuat dari array lokal **MUST** dideklarasikan di blok yang sama dengan array itu
  atau di blok yang lebih dalam (`E0531`). Slice dari parameter slice dan dari string literal tidak dibatasi.
  Catatan: di v0.1 slice dari array di blok dalam hanya bisa sampai ke blok luar lewat `var` slice, yang sudah ditolak
  `E0530`. `E0531` disimpan untuk bentuk yang belum ada di v0.1, misalnya blok sebagai ekspresi.
- Slice dioper ke parameter `[]T` **tanpa** `lend`. Slice sudah merupakan view.
- Elemen slice **MUST NOT** `void` atau `never`: `E0426` di `[` slice (§3.1).

## 8.4 String

- String literal dengan konteks `[]u8` → slice statis.
- Dengan konteks `[N]u8` → array; `N` wajib sama dengan jumlah byte (`E0431`).
- Tidak ada tipe string khusus dan tidak ada terminator nol otomatis.
