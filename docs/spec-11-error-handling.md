# 11. Error handling

**Prinsip set error bawaan.** Set error bawaan hanya untuk error yang dihasilkan operasi bahasa (operator checked, indeks; nanti
konversi float). Error dari library tinggal di modul library-nya dan selalu ditulis dengan awalan modul (`std.IoE`). Set bawaan baru
**MUST** mengikuti prinsip ini dan disebut di RFC fitur yang membawanya.

## 11.1 Set error

```gex
pub type OrderE error {
    NotFound { id: u32 },
    TooLarge { need: u64, max: u64 },
    BadTotal,
}
```

- Set tertutup. Varian tanpa data ditulis namanya saja. Varian berdata membawa **field bernama** (`NotFound { id: u32 }`), paling sedikit satu field. Gaya ini sengaja berbeda dari union (satu payload tanpa nama): error membawa beberapa keterangan untuk pemanggil.
- Deklarasi diperiksa **saat deklarasi**, juga bila set tidak dipakai dan juga di modul yang tidak di-`use`:
  - set tanpa varian = `E0421`;
  - nama varian ganda = `E0422` (pesan "variant", lokasi pertama); nama field ganda dalam satu varian = `E0422` (pesan "field");
  - nama field yang ada di tabel nama bawaan §5.1 = `E0423` (aturan nama field §4.2);
  - nama varian `ok` atau `err` = `E0423` dengan hint `ok/err are reserved for result patterns; choose another variant name`;
  - tipe field: primitif, struct, enum, union. Array, atau struct/union yang memuat array = `E0424` (v0.0.3); slice = `E0530`; `void` atau `never` = `E0426`; tipe set error = `E0427` (§11.4).
- Set error tidak bisa menjadi field struct, payload union, atau payload error (`E0427`), jadi tidak ada rekursi lewat set error dan `E0420` tidak berlaku untuknya. Contoh: `pub type E error { A { s: S } }` dengan `pub type S struct { pub e: E }` = tepat satu `E0427` di field `e`.
- Varian dan field payload **tidak** punya visibilitas sendiri; isinya mengikuti visibilitas set, jadi semua field bisa dibaca di mana pun set itu terlihat. `pub` di depan varian atau field payload = `E0201` dengan hint `the data of a variant follows the visibility of its type`.
- Set `pub` yang field payload-nya bertipe privat = `E0312` (aturan A3).
- Modul lain **boleh** membuat varian set `pub`: `return error m.E.V { ... }`. Ini disengaja, untuk fungsi pembungkus.
- Akhiran `E` (`OrderE`) adalah konvensi; compiler tidak memaksanya.

## 11.2 Set error bawaan

| Set | Varian | Sumber |
|---|---|---|
| `ArithE` | `Overflow`, `DivZero`, `NotFinite` | Operator checked, `narrow` |
| `IndexE` | `OutOfBounds` | Indeks dan slicing checked |

`std.IoE` dan `testing.TestE` didefinisikan library standar (§12).

## 11.3 Fungsi yang bisa gagal

```gex
fn find(list: []Order, id: u32) -> Order ? OrderE {
    for o in list {
        if o.id == id {
            return o;
        }
    }
    return error OrderE.NotFound { id: id };
}
```

- `return v;` → sukses. `return;` untuk `-> void ? E`.
- `return error E.V;` atau `return error E.V { f: x };` → gagal. `E` **MUST** sama dengan set di signature (`E0620`).
- `return error e;` dengan `e` bertipe `E` (misalnya hasil `err(e)` di `match`) juga legal.
- Di `return error E.V;`, `E` adalah path set error sebagaimana terlihat di file itu: `ArithE.Overflow`, atau
  `std.IoE.WriteFailed` dengan `use std;`. `IoE.WriteFailed` tanpa `std.` tidak menamai apa-apa (`E0401`). Satu nama saja
  (`return error e;`) **MUST** binding bertipe set itu: nama yang tidak menamai binding = `E0307`; binding bertipe lain = `E0620`, dengan pesan
  yang menyebut tipe binding dan set di signature. Nama yang dikenal tetapi bukan binding (misalnya `immune`, tipe, fungsi, atau nama set itu sendiri)
  berbunyi `"K" is not a binding; return error takes a variant of OrderE or a binding of type OrderE`, bukan `unknown name`; nama yang tidak dikenal tetap
  `unknown name "K"`. Hint `a variant is written with its set: 'return error OrderE.K;'` hanya bila `K` varian set di signature; selain itu hint mendaftar
  varian set itu menurut urutan deklarasi, paling banyak lima lalu `, ...`: `variants of OrderE: NotFound, BadTotal`.
- Varian yang tidak ada di set (`return error E.Nope;`, juga `return error m.E.Nope;`) = `E0425` dengan teks yang sama dengan enum dan
  union: `error set E has no variant "Nope"`.
- Field payload ditulis seperti literal struct: setiap field tepat sekali, urutan bebas, dievaluasi menurut urutan tulis (§6.11). Kurang, lebih, ganda, atau tidak dikenal = `E0430`: field kurang `missing field "id" in error variant NotFound`; field lebih atau tidak dikenal `error variant NotFound has no field "x"` dengan hint daftar field varian itu; field ganda memakai pesan field ganda literal struct.
- Varian tanpa data ditulis tanpa kurung kurawal: `return error E.A;`. `E.A { }` = `E0430` ("variant A carries no data; write E.A").

## 11.4 Menangani hasil `T ? E`

Ekspresi bertipe `T ? E` **MUST** langsung diikuti salah satu dari ini (`E0602`):

| Bentuk | Syarat | Arti |
|---|---|---|
| `expr?` | Set error `expr` **identik** dengan set di signature fungsi (`E0603`) | Kalau gagal, teruskan errornya |
| `expr?(S)` | `S` adalah surface dari set `expr` ke set fungsi (`E0604`) | Kalau gagal, petakan lewat `S`, lalu teruskan |
| `match expr { ok(v) => ..., err(e) => ... }` | `ok` dan `err` wajib keduanya | Ditangani manual |

- Hasil `T ? E` **MUST NOT** disimpan di binding (`const r = f();` = `E0602`).
- `?` di fungsi yang tidak mengembalikan error = `E0605`.
- `ok(_)` dan `err(_)` membuang nilainya secara tertulis.

**Nilai error.** Nilai bertipe set error hanya ada di tiga tempat: binding `err(e)`, binding field di arm `match` yang subjeknya nilai error (§10.6), dan parameter fungsi. Nilai itu boleh menjadi subjek `match`, argumen fungsi, dan `return error e;`.

- Tipe set error di tempat lain = `E0427` ("an error value can only be bound by err(e), by a match arm, or passed as a parameter in v0.1"). Tempat-tempat itu:
  - field struct, payload union, payload error;
  - tipe kembalian `-> OrderE` (bukan `-> T ? OrderE`);
  - `const`/`var` bertipe error, termasuk salinan `const x = e;`;
  - `immune`, elemen array, slice `[]E`.
- `E0427` diperiksa **saat deklarasi** untuk field, payload, tipe kembalian, dan `immune`, juga bila deklarasi itu tidak dipakai dan juga di modul yang tidak di-`use`. Untuk `const`/`var` lokal, saat fungsi diperiksa.
- **Prioritas:** kalau satu deklarasi (fungsi, struct, union, set error, surface, `immune`) melanggar `E0427` dan `E0312` sekaligus, hanya `E0427` yang dilaporkan untuk deklarasi itu. Contoh: `pub fn f(e: E) -> E` dengan `E` privat = tepat satu `E0427`, di tipe kembalian.
- `OrderE.BadTotal` sebagai nilai di luar `return error` = `E0307`. `==` atas nilai error = `E0414`. `e.id` = `E0412` dengan hint `the payload of an error is read with match`.
- `?` hanya untuk set yang sama persis (nominal): dua set dengan varian yang sama tetap dua set berbeda; antar set wajib `?(S)`.

## 11.5 `surface`

**`#[...]` adalah penanda domain, bukan atribut.** Ia selalu diikuti blok `{ ... }` milik domain itu, tidak menempel pada item lain, tidak
punya argumen, dan tidak membangkitkan kode. Di v0.1 **tidak ada domain yang tersedia**: seluruh blok `#[blueprint] { ... }`,
termasuk blok kosong dan blok yang berisi `surface`, = `E0290` (`domain #[blueprint] is not available yet`; D-103) dengan hint
`surface is a top-level item: write surface S: A -> B { ... } without #[blueprint]`. `#[cpu]` dan `#[os]` = `E0290` tanpa hint. Nama
domain lain, termasuk `gpu`, = `E0201`; kata cadangan penuh sesudah `#[` (`#[sail]`) tetap `E0290`, karena §2.3 berlaku "di posisi mana pun". Penanda yang tidak diikuti blok (`#[blueprint]` lalu `pub fn ...`) atau yang punya argumen
(`#[blueprint(x)] { }`) adalah kesalahan sintaks `E0201` untuk nama domain apa pun, sebelum aturan `E0290` di atas. Tidak ada `#![...]`, `#[derive]`, atau `#[test]`; `#!` adalah satu `E0101` (`#` yang tidak langsung diikuti `[`), tanpa diagnostik turunan untuk `!`. `#` harus langsung menempel pada `[` (§2.4).
**Blueprint adalah domain memori saja; `surface` bukan bagian blueprint**. Blueprint penuh menunggu RFC blueprint (v0.0.6).

`surface` adalah item top-level biasa untuk pemetaan error antar set, dengan visibilitas §4:

```gex
pub surface ArithToOrder: ArithE -> OrderE {
    Overflow  => OrderE.BadTotal,
    DivZero   => OrderE.BadTotal,
    NotFinite => OrderE.BadTotal,
}
```

- **Exhaustive**: setiap varian set sumber **MUST** muncul tepat sekali: varian yang tidak muncul = `E0630`, varian yang muncul dua kali = `E0611`
  (sama dengan `match`, §10.6; D-099). Wildcard dilarang (`E0631`).
- Nama di kiri `=>` adalah varian set sumber; varian yang tidak ada = `E0425`.
- **Path target** **MUST** sama persis dengan cara set tujuan ditulis di signature surface itu, ditambah `.Varian`:
  `SrcE -> AppE` memakai `AppE.Missing`, `SrcE -> m.AppE` memakai `m.AppE.Missing`. Prefiks yang berbeda dari tulisan signature (set
  lain, path lebih panjang atau lebih pendek, prefiks modul yang tidak ada atau tidak sesuai signature) = `E0620` dengan hint yang
  menyebut bentuk benar (`write AppE.Missing`), sama artinya dengan `return error E.V` yang setnya bukan set signature (§11.3).
  Prefiks benar tetapi varian tidak ada = `E0425`.
- Target **MUST** varian set tujuan **tanpa payload** (`E0632`). Payload varian sumber dibuang; ini disengaja dan tertulis di sini.
- Surface privat atau `pub` (§4) dan dirujuk seperti item lain: `x?(order.ArithToOrder)` dari modul lain, hanya untuk surface `pub`.
- Surface `pub` yang set sumber atau set tujuannya privat = `E0312` (aturan A3, RFC-012). Surface privat boleh memakai set privat di modulnya.
- Satu modul boleh punya banyak surface. Nama ganda = `E0310`.

## 11.6 `main`

| Signature | Perilaku |
|---|---|
| `pub fn main() -> void` | Keluar dengan kode 0 |
| `pub fn main() -> void ? E` | Gagal: cetak `error: main.OrderE.NotFound` ke stderr, keluar dengan kode 1 |
| `pub fn main() -> never` | Tidak pernah selesai normal |

Set buatan user dicetak dengan nama modulnya, **juga untuk modul `main`**: `error: main.OrderE.NotFound`, `error: m.E.Bad`. Set bawaan tanpa modul tetap tanpa awalan (`error: ArithE.Overflow`); `std.IoE` dicetak seperti sebelumnya. Payload tidak dicetak. Set error di `pub fn main() -> void ? E` **MUST** `pub` (`E0312`, aturan A3 tanpa pengecualian untuk `main`).

`main` tidak menerima argumen di v0.1. Modul entry ditentukan `rotor.toml` (`build.entry`).

- Modul entry (`build.entry`, §12.3) **MUST** punya `pub fn main()` tanpa parameter, dalam salah satu dari tiga bentuk di
  atas. Selain itu = `E0705`: tidak ada `main`, `fn main` tanpa `pub` (hint `write pub fn main`), `main` berparameter, atau tipe
  kembalian lain, termasuk `-> never ? E`.

## 11.7 Entry point hosted

Program hosted dimulai dari `main` C yang dibuat compiler (*shim*). Shim mengerjakan ini, dan hanya ini:

1. `gx_rt_init()`.
2. Memanggil `main` Gear-X.
3. Mengakhiri proses dengan `_Exit(0)` kalau `main` selesai sukses, atau dengan `_Exit(1)` setelah mencetak
   `error: <set>.<varian>` ke stderr kalau `main` mengembalikan error (§11.6). Shim tidak kembali dari `main` C
   (kembali dari `main` C sama dengan `exit()`, yang menjalankan langkah penutupan library C).

`panic` di mana pun mengakhiri proses seketika dengan kode 101 (§10.7). `main -> never` tidak pernah sampai ke langkah 3.

Isi `gx_rt_init` per platform:

| Platform | Langkah | Alasan |
|---|---|---|
| Linux (disertifikasi) | `signal(SIGPIPE, SIG_IGN)` | Menulis ke pipe yang sudah ditutup menjadi `std.IoE.WriteFailed` lewat jalur error biasa, bukan proses mati oleh sinyal |
| Windows (belum disertifikasi, D-025) | `_setmode(1, _O_BINARY)`, `_setmode(2, _O_BINARY)` | stdout dan stderr ditulis byte apa adanya, tanpa terjemahan `\n` menjadi `\r\n` |

Tidak ada langkah lain. Shim dan runtime **MUST NOT**:

- mendaftarkan fungsi `atexit` atau `at_quick_exit`;
- mengalokasi heap;
- membaca environment, argumen program (`main` C adalah `int main(void)`), atau stdin;
- menulis lewat stream stdio (`printf`, `FILE`). Semua output lewat `write` langsung, jadi tidak ada buffer yang perlu
  di-flush;
- memanggil `setlocale`. Locale tetap `"C"`, jadi format angka tidak bergantung pada lingkungan;
- mengubah disposisi sinyal selain yang ada di tabel.

Inisialisasi library C sebelum `main` C (*crt0*) di luar kendali compiler. Entry bare-metal (vector reset, startup
tanpa OS) bukan urusan shim; itu ditulis user di blueprint, di luar v0.1.
