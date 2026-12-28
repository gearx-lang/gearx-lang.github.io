# 10. Statement dan kontrol

## 10.1 Assignment

- `place = expr;` dengan akar place `var` lokal atau parameter `lend mut`.
- Place adalah nama, rantai field (`p.x`, `p.a.b`), atau elemen array yang terbukti (§8.2). Seluruh struct juga place: `p = T { ... };` dan `p = q;` sah. Field dari nilai sementara (`f().x`) bukan place untuk assignment.
- Akar `const`, parameter biasa (salinan), atau `immune` = `E0502`. Akar parameter `lend` = `E0551`. Field privat dari modul lain = `E0305`.
- Tidak ada assignment majemuk (`+=` dan sejenisnya).
- **Urutan:** place target, termasuk indeks dan rantai field, dievaluasi lebih dulu, lalu sisi kanan (urutan baca §6.11). `a[i] = f(lend mut i)` menulis elemen dengan `i` sebelum `f` dijalankan. RFC perluasan §9 yang dijadwalkan sebelum slice (v0.0.3) dapat mengganti aturan ini dengan penolakan.

## 10.2 Statement ekspresi

- Hanya pemanggilan fungsi yang boleh jadi statement ekspresi.
- Hasilnya **MUST** `void` (`E0525`). Membuang nilai kembalian = error.
- Hasil `T ? E` **MUST** ditangani (§11.4) (`E0602`).

## 10.3 `if` (statement)

```gex
if a < b {
    ...
} else if a == b {
    ...
} else {
    ...
}
```

Kondisi **MUST** `bool`.

## 10.4 `if` (ekspresi)

```gex
const m = if a < b { a } else { b };
```

- `else` wajib (`E0231`).
- Setiap cabang berisi **tepat satu ekspresi** tanpa `;`. Tidak ada statement di dalamnya.
  Logika yang lebih panjang ditulis dengan `if` statement dan `var`.
- Tipe kedua cabang identik, atau salah satunya `never`.

## 10.5 Loop

```gex
loop { ... }                         // tanpa akhir; keluar lewat break/return
while cond { ... }
for x in arr { ... }                 // x = copy setiap elemen; arr: [N]T atau []T
for i: u32 in 0..10 { ... }          // 0, 1, ..., 9
for _: u8 in 0..8 { ... }            // jumlah ulangan; tipe dari konteks batas atau anotasi
outer: loop { ... }                  // label
```

- Range `a..b`: ujung akhir tidak termasuk. Kalau `a ≥ b`, loop tidak jalan. Tipe `a` dan `b` identik
  dan **MUST** integer. Variabel loop `const` di setiap iterasi.
- Tipe variabel loop range adalah tipe anotasinya. Tanpa anotasi, tipenya adalah tipe batas yang bukan literal angka,
  dan batas yang lain mengikuti tipe itu. Kalau kedua batas literal dan tidak ada anotasi, tidak ada tipe (`E0403`).
- `break` dan `continue` di dalam loop yang **bersarang** di loop lain (dalam fungsi yang sama) **MUST** memakai label (`E0560`),
  dan loop yang dituju **MUST** berlabel. Di loop yang tidak bersarang, label opsional.
- `break` atau `continue` di luar loop = `E0560`.

## 10.6 `match`

```gex
match mode {
    Auto => run_auto(),
    Manual => {
        stop();
        log();
    },
}

match cmd {
    Set(s) => apply(s),
    Target(t) => set_target(t),
    Status => report(),
}
```

- Subjek: enum, union, nilai error, atau hasil `T ? E` (§11.4).
- **Exhaustive:** setiap varian **MUST** muncul tepat sekali (`E0610`, `E0611`).
- **Tidak ada arm wildcard** (`_ => ...`) (`E0612`). Varian baru di tipe harus memaksa semua `match` diperbarui.
- `_` hanya boleh sebagai pengikat yang dibuang: `Set(_) =>`.
- **Nama di arm** (enum dan union) selalu nama varian dari tipe subjek, ditulis tanpa nama tipe (`Auto =>`, bukan `Mode.Auto =>`, yang = `E0201`). Nama itu **tidak pernah** menjadi binding baru dan tidak pernah menangkap kasus lain. Nama yang bukan varian tipe subjek = `E0425`, juga bila ditulis huruf kecil (`other =>`), salah ketik (`Manul =>`), atau sama dengan binding, tipe, atau fungsi yang terlihat di scope.
- **Arm untuk hasil `T ? E`.** Hasil dicocokkan seperti tipe dengan dua varian, `ok` dan `err`. Arm lain apa pun (`Foo =>`, `Foo(z) =>`, `Bar { k: w } =>`, `Ok(v) =>`, `Err(e) =>`) = `E0425` dengan hint
  `a result is matched with ok(v) and err(e)`; `_ =>` tetap `E0612`.
  `ok` dan `err` bukan keyword: parser membaca arm `ok(v)` seperti varian biasa, dan checker memutuskan dari tipe subjek.
  Di luar arm, keduanya nama biasa. Karena itu varian enum, union, atau set error bernama `ok` atau `err` = `E0423` (§4.3, §4.4, §11.1).
  Binding arm mengikuti aturan shadowing: `err(err) =>` saat `err` sudah ada di scope luar = `E0503`. Bentuk ikatan `ok` dan `err`
  mengikuti aturan `E0613` di bawah: keduanya membawa data, jadi `ok =>`, `err =>`, dan bentuk kurung kurawal (`ok { x: y } =>`) = `E0613`.
- **Satu error per statement `match`** (§16): satu `match` melaporkan paling banyak satu `E0425`, untuk arm salah pertama menurut urutan
  sumber; arm salah berikutnya dan `E0610` tidak dilaporkan bersamanya. Berlaku untuk enum, union, error, dan hasil. Isi blok arm punya
  batas sendiri.
- **Jumlah ikatan sesuai varian** (`E0613`), dua arah: varian tanpa data ditulis tanpa kurung (`Auto(x) =>` dan `Auto(_) =>` = `E0613`); varian yang membawa data wajib diikat atau dibuang eksplisit (`Set =>` = `E0613`, tulis `Set(s) =>` atau `Set(_) =>`), konsisten dengan `ok(_)`/`err(_)` (§11.4).
- **Salinan (union, RFC-011):** subjek `match` dievaluasi tepat sekali dan **disalin** sebelum arm dipilih. Ikatan payload (`Set(v)`) adalah salinan dari salinan subjek itu, bukan referensi. Assignment ke ikatan = `E0502`. Mengubah variabel subjek di dalam arm (`c = Cmd.Set(2);`) tidak mengubah ikatan: ikatan tetap bernilai lama. Bentuk pinjam untuk payload besar belum ada.
- **Varian error berdata.** Pola ditulis `Varian { field: nama }` atau `Varian { field: _ }`, satu bentuk saja:
  ```gex
  match e {
      NotFound { id: x } => use_id(x),
      TooLarge { need: n, max: _ } => report(n),
      BadTotal => fallback(),
  }
  ```
  - Bentuk singkat `NotFound { id }` = `E0201` dengan hint `write id: x or id: _`. Ini sejalan dengan literal struct, yang juga tidak punya bentuk singkat.
  - Semua field wajib tepat sekali; field yang tidak dipakai ditulis `_`. Urutan bebas, seperti literal struct. Field kurang, ganda, atau tidak dikenal = `E0430`.
  - Bentuk ikatan sesuai varian (`E0613`): varian berdata tanpa kurung kurawal (`NotFound =>`), bentuk posisional (`NotFound(x) =>`, hint `write NotFound { id: x }`), dan varian tanpa data dengan kurung kurawal (`BadTotal { } =>`) semuanya `E0613`.
  - Ikatan field adalah salinan dari salinan subjek, sama dengan union. Assignment ke ikatan = `E0502`.
- **Isi pola hanya nama binding atau `_`** (enum, union, error, `ok`, `err`). Pola dengan nilai literal (`Set(5) =>`, `NotFound { id: 5 } =>`) tidak ada di v0.1: `E0201`, dengan hint `a pattern holds a name or _; compare the value with if inside the arm`.
- Dua binding bernama sama dalam satu pola, atau binding yang sama dengan nama di scope luar, = `E0503`.
- **Match-statement:** setiap arm adalah blok `{ ... }`, atau pemanggilan fungsi yang berlaku sebagai statement ekspresi
  (§10.2): hasil selain `void` = `E0525`, hasil `T ? E` yang tidak ditangani = `E0602`.
- **Match-ekspresi** (`const x = match ...`): setiap arm adalah satu ekspresi, atau blok yang tidak pernah sampai ke
  akhirnya. Blok itu bertipe `never`: setiap jalurnya berakhir dengan `return`, `break`, `continue`, `panic`, atau loop
  tanpa akhir. Blok yang bisa sampai ke akhirnya = `E0412`. Semua arm bertipe identik atau `never`.

## 10.7 `panic`

```gex
panic(0x21);
```

- Argumen `u32`. `panic` adalah statement; ia mengakhiri alur. Untuk posisi ekspresi yang membutuhkan `never` (misalnya
  cabang `else` pada `if`-ekspresi), panggil fungsi `-> never`.
- Program berhenti seketika. **Tidak ada kode lain yang dijalankan.**
- Runtime hosted v0.1 mencetak ke stderr `panic: 0x00000021 at src/main.gex:12:5`, lalu keluar dengan kode **101**.
- Kode panic dicetak sebagai `0x` diikuti tepat 8 digit heksadesimal huruf kecil: `panic: 0x0000002a at src/main.gex:12:5`.
