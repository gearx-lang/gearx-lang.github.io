# 5. Binding dan visibilitas

## 5.1 `const` dan `var`

```gex
const x: u32 = 10;
const y = compute(x);      // tipe dari sisi kanan
var acc: i64 = 0;
```

- `const` dan `var` hanya di dalam fungsi. `const` di top-level = `E0201` dengan hint `a top-level constant is written immune NAME: T = value;`
  (juga untuk `pub const`; RFC-013). Perbedaan `const` dan `immune` (§4.6):

  | | `const` | `immune` |
  |---|---|---|
  | Tempat | di dalam fungsi | hanya top-level |
  | Nilai dihitung | saat statement dijalankan; sisi kanan boleh ekspresi apa pun | saat kompilasi (`E0440`, `E0441`) |
  | Visibilitas | lokal di bloknya | privat atau `pub` |
  | Slice `[]T` | boleh | tidak boleh |
  | Penulisan nama (konvensi, tidak diperiksa compiler) | `huruf_kecil` | `HURUF_BESAR` |

- Wajib diinisialisasi (`E0501`). `var x: u32;` tanpa nilai tidak ada.
- Inferensi tipe hanya dari sisi kanan. Kalau sisi kanan tidak punya tipe sendiri (literal tanpa konteks), anotasi wajib (`E0403`).
- Tipe binding **MUST NOT** `void` atau `never`, baik ditulis (`const x: void = nothing();`) maupun disimpulkan (`const x = nothing();`): `E0426` di kata
  `const` atau `var` (§3.1). Binding bertipe array dengan elemen `void` atau `never` mendapat `E0426` elemen array (§8.1), bukan `E0426` binding. Binding
  seperti itu tidak melaporkan error lain, dan pemakaiannya tidak menimbulkan error lanjutan (§16).
- `const` tidak bisa di-assign ulang (`E0502`) dan tidak bisa dipinjam `lend mut` (`E0550`).
- **Tidak ada shadowing** (`E0503`): nama lokal tidak boleh sama dengan nama yang terlihat di scope mana pun yang melingkupinya,
  termasuk parameter, nama top-level di modul yang sama, dan nama modul dari `use`.
- **Nama bawaan.** Tabel ini satu-satunya daftar nama bawaan bahasa; bagian lain spec dan daftar error merujuknya:

  | Nama | Jenis |
  |---|---|
  | `uN` (1 ≤ N ≤ 64), `i8`, `i16`, `i32`, `i64`, `usize`, `f32`, `f64`, `bool` | tipe primitif (§3.1) |
  | `ArithE`, `IndexE` | set error bawaan (§11.2) |
  | `widen`, `narrow`, `wrap`, `bitcast` | fungsi konversi (§7) |
  | `len` | fungsi bawaan (§8) |
  | `trunc` | dicadangkan untuk pembulatan float (v0.0.4); bukan fungsi di v0.1 |

  Nama di tabel tidak boleh dideklarasikan ulang oleh program. Deklarasi dengan nama itu (fungsi, tipe, `immune`, `surface`, parameter,
  binding, variabel loop) = `E0306` di top-level dan `E0503` di dalam fungsi. Nama **field** (struct dan payload error) yang ada di tabel =
  `E0423` (§4.2). `void` dan `never` juga tipe bawaan, tetapi keduanya keyword (§2.2): di posisi nama mana pun parser menolaknya lebih
  dulu dengan `E0201`. Nama varian tidak terkena aturan ini, kecuali `ok` dan `err` (§10.6). `IoE` tidak ada di tabel: ia milik `std`
  (§11) dan sah sebagai nama.
- **`trunc`.** Pemanggilan `trunc(x)` dan rujukan lain ke nama `trunc` = `E0307`; deklarasi bernama `trunc`, termasuk
  `fn trunc()`, = `E0306` di top-level dan `E0503` di dalam fungsi; field bernama `trunc` = `E0423`. Semua diagnostik itu membawa hint
  persis `integer truncation is now wrap(x); trunc is reserved for float rounding (v0.0.4)`.
- Nama tipe top-level **MUST NOT** sama dengan nama modul yang di-`use` di modul itu (`E0316`): `a.f()` harus selalu jelas, fungsi modul `a` atau fungsi milik tipe `a` (§4.7).

## 5.2 Scope

- Setiap `{ }` membuat scope baru. Binding berakhir di akhir blok tempat ia dideklarasikan.
- Nama di posisi nilai **MUST** merujuk ke binding, fungsi, atau item yang terlihat di tempat itu. Nama yang tidak
  dikenal, atau yang bukan nilai (nama tipe, fungsi tanpa `(...)`, varian error di luar `return error`), = `E0307`.
