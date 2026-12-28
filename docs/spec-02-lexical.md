# 2. Leksikal

## 2.1 Karakter dan identifier

- File sumber: UTF-8. Di luar string literal dan komentar, hanya karakter ASCII yang boleh.
  Di luar string literal dan komentar, satu karakter non-ASCII adalah **satu** kesalahan `E0101` yang menyebut karakter itu.
  Byte order mark UTF-8 (`EF BB BF`) di awal file juga satu `E0101` dengan petunjuk "simpan file tanpa BOM"; ia tidak dilewati
  diam-diam.
- **Byte yang bukan UTF-8 yang sah ditolak di mana pun**: di identifier, string, literal karakter, komentar, dan di antara token
  (`E0101`, "byte 0xNN is not UTF-8"). Satu rentetan byte berurutan yang tidak membentuk UTF-8 yang sah adalah **satu** kesalahan,
  dilaporkan di byte pertamanya (di literal karakter: di awal literal, seperti semua kesalahan literal karakter, §2.5, Q-071); dua rentetan yang dipisah byte yang sah adalah dua kesalahan. Lexer lanjut sesudah rentetan itu tanpa
  diagnostik turunan. Escape `\xHH` di string tetap sah (sumbernya ASCII); UTF-8 yang sah di string dan komentar diterima dan byte-nya
  sampai ke keluaran.
- **Karakter arah teks** (U+202A sampai U+202E dan U+2066 sampai U+2069) **MUST NOT** muncul mentah di string literal dan komentar (`E0101`):
  karakter itu membuat source tampil berbeda dari yang dibaca rotor ("Trojan Source"). Setiap karakter itu satu `E0101` di posisinya, dengan pesan persis
  `bidirectional text control character U+202E is not allowed in a string literal or comment` (kode titik empat digit heksadesimal huruf besar) dan hint persis
  `it can make the source display differently from what rotor reads; in a string, write its bytes with \xHH escapes`. Byte yang sama tetap bisa ditulis di string dengan `\xHH`.
  Karakter Unicode lain di string dan komentar tetap sah. Karakter kontrol C0 dan DEL mentah di string dan komentar belum diputuskan.
- **Setiap karakter isi string literal, literal karakter, dan komentar diperiksa di posisinya sendiri sebelum dibaca sebagai escape**. Untuk setiap karakter, juga karakter tepat sesudah `\`, urutannya:
  1. Akhir baris atau akhir berkas mengakhiri string literal atau literal karakter. Literal yang belum ditutup adalah `unterminated string literal`
     atau `unterminated character literal` di awal literal, juga bila akhir baris itu tepat sesudah `\`.
  2. Byte yang bukan UTF-8 yang sah: pesan byte di atas, di posisi byte itu; di literal karakter di awal literal (§2.5, Q-071).
  3. Di string literal dan komentar, karakter arah teks: pesan karakter arah teks di atas, di posisi karakter itu. Di literal karakter, karakter yang
     bukan ASCII: `character literal '<c>' is not ASCII` dengan hint `character literals hold ASCII only`, di awal literal; karakter yang
     tidak tercetak ditampilkan sebagai escape (`'\u202e'`).
  4. Baru sesudah itu karakter sesudah `\` dibaca sebagai escape (§2.5).

  Karakter yang ditolak di langkah 1 sampai 3 tidak dibaca sebagai bagian escape: `\` sebelumnya tidak mendapat pesan escape, dan pembacaan lanjut
  sesudah karakter itu. Jadi di string, `\` yang diikuti U+202E adalah satu `E0101` karakter arah teks di posisi U+202E; `\x` yang diikuti U+202E adalah
  `E0101` escape heksadesimal salah di posisi `\` ditambah `E0101` karakter arah teks di posisinya. Literal karakter `'`, `\`, U+202E, `'` adalah satu
  `E0101` `character literal '\u202e' is not ASCII`. Perlindungan ini tidak bergantung pada daftar escape. Daftar sembilan karakter arah teks sama dengan
  daftar Trojan Source (CVE-2021-42574).
- Spasi putih adalah spasi, tab, CR, dan LF. Karakter kontrol lain (VT, FF, NUL, DEL, ESC) di luar string literal dan komentar
  = `E0101`. Baris dihitung dari LF saja: CRLF satu pemisah baris, CR tunggal hanya spasi putih.
- Identifier: `[A-Za-z_][A-Za-z0-9_]*`. Huruf besar/kecil tidak membawa arti apa pun bagi compiler (tidak mengatur
  visibilitas). `a` dan `A` adalah dua nama berbeda.
- `_` sendirian bukan identifier. Ia hanya dipakai sebagai pengikat yang dibuang di pola (`ok(_)`) dan di `for _ in`.
- Konvensi gaya (tidak dicek compiler v0.1): tipe `PascalCase`, fungsi dan variabel `snake_case`,
  varian enum/union/error `PascalCase`, `immune` `UPPER_SNAKE_CASE`.

## 2.2 Keyword aktif v0.1

```text
fn type struct enum union error
pub const var immune use test
return if else match loop while for in break continue panic
lend mut and or not true false void never
surface
Inject self
```

`Inject` membuka blok fungsi milik tipe (§4.7); ejaannya persis dan peka huruf besar, tanpa alias (`inject` dan ejaan lain adalah identifier biasa). Ejaan lama `Injct` diganti oleh RFC-012 tanpa masa transisi: `Injct: T { ... }` adalah error sintaks biasa (`E0201`).
`self` adalah **keyword penerima** (§4.7): ejaannya didefinisikan di satu tempat dan dapat diganti lewat RFC tanpa mengubah semantik. Bagian lain spec menyebutnya "keyword penerima".

**Bukan keyword.** Kata berikut identifier biasa di luar tempat istimewanya:

- `ok` dan `err`: bermakna hanya sebagai varian hasil di arm `match` atas `T ? E` (§10.6, §11.4). Di tempat lain keduanya nama biasa:
  variabel, parameter, field, fungsi, modul.
- `blueprint`, `cpu`, `os`: nama domain, hanya di dalam `#[...]` (§2.3, §11.5).
- `align`: hanya tepat sesudah `struct` (§4.2).
- `pb` dan `pv`: penanda visibilitas lama, sekarang identifier biasa (`var pv: u8 = 0;` sah). Ditulis di awal item atau field
  (`pb fn f`, `pv x: u8`) = `E0201` dengan hint `items are private by default; write pub for a public item`.

## 2.3 Kata dicadangkan dan kata kontekstual

**Kata cadangan penuh** (11 kata, ditolak dengan `E0290` di posisi mana pun, juga sebagai nama):

```text
Obey sail anchor row cancel secret declassify budget range collect acute
```

Pesan `E0290` untuk kata cadangan yang dipakai sebagai nama netral dan tidak menjanjikan fitur: `"sail" is a reserved word and cannot be
used as a name`. Pesan untuk fitur yang memang ditunda (misalnya `struct align`, §4.2) tidak berubah.

**Kata kontekstual** hanya istimewa di tempat yang disebut; di tempat lain mereka identifier biasa:

| Kata | Istimewa di | Arti |
|---|---|---|
| `pg` `layout` `map` `mmio` `slot` `bind` `static` `noinit` | di dalam blok `#[blueprint] { ... }` | RFC blueprint (v0.0.6) |
| `asm` | di dalam blok `#[cpu] { ... }` | domain CPU (v0.2+) |
| `blueprint` `cpu` `os` | sebagai nama domain di dalam `#[...]` | §11.5 |

Karena seluruh `#[blueprint]`, `#[cpu]`, dan `#[os]` ditolak di v0.1 (§11.5), kata kontekstual di tabel ini dalam praktik adalah nama biasa
di v0.1; tabel mencatat tempat mereka kelak istimewa.

**Aturan kata kunci model memori.** Kata kunci model memori kelak **MUST** kontekstual di dalam `#[blueprint]`, tidak pernah
cadangan penuh.

**Kata yang dibebaskan:** `expand`, `targets`, `with`, `handle`, `gpu`, `ownership`, `own`, `linear`, `copy`, `move` adalah
identifier biasa.

`Obey` dicadangkan untuk blok persetujuan aturan memori; bloknya menunggu RFC blueprint v0.0.6. Ejaannya persis dan peka huruf besar: `obey` dan ejaan lain adalah identifier biasa. `Inject` aktif sejak RFC-007 (§2.2, §4.7).

**Keyword yang dihapus.** `xor` bukan keyword aktif dan bukan fitur yang ditunda: ia dihapus dari bahasa. Memakainya di mana
pun, sebagai operator atau sebagai nama, adalah `E0108` ("XOR ditulis `^`"), bukan `E0290`.

**Nama domain.** Di dalam `#[...]` (§2.4), nama `blueprint`, `cpu`, dan `os` dicadangkan (`E0290`, §11.5); nama lain, termasuk `gpu`,
= `E0201`. Di luar `#[...]` ketiganya identifier biasa.

## 2.4 Operator dan tanda baca

```text
+%  -%  *%          wrap (integer)
+|  -|  *|          saturasi (integer)
+?  -?  *?  /?  %?  checked (integer dan float, %? hanya integer)
+~  -~  *~  /~      IEEE mentah (float)
&  |  ^  ~  <<  >>  bitwise (not adalah keyword; XOR ditulis ^)
==  !=  <  <=  >  >=
=   .   ..   ,   :   ;   ->   =>   ?
(  )  [  ]  {  }
#[                  penanda domain (§11.5): # harus langsung menempel pada [
```

Lexer **MUST** menolak token yang tidak ada di daftar, dengan pesan yang membantu:

| Ditemukan | Kode | Pesan / petunjuk |
|---|---|---|
| `+` `*` `/` `%` sendirian | `E0102` | operator polos tidak ada; gunakan `+%`, `+|`, `+?`, atau `+~`. Dilaporkan checker, bukan lexer, supaya pesannya menyebut tipe; kode tetap `E0102` |
| `-` sendirian (bukan literal negatif, §2.5) | `E0102` | sama |
| `!` sendirian | `E0103` | gunakan `not` |
| `&&`, `||` | `E0104` | gunakan `and`, `or` |
| urutan persis `^[blueprint]` | `E0105` | bentuk lama; hint `^[blueprint] is the old spelling of #[blueprint], which is not available yet; write surface as a top-level item` |
| `/*` | `E0106` | komentar blok tidak ada; gunakan `//` |
| `&^` (`&` langsung diikuti `^`) | `E0107` | AND-NOT tidak ada; tulis `a & ~b` |
| `xor` (di mana pun) | `E0108` | `xor` dihapus; XOR ditulis `^` |
| `#` yang tidak langsung diikuti `[` | `E0101` | `#` hanya sah sebagai `#[domain]` |

**Hint `E0102` menurut tipe operasi.** Hint hanya menyebut bentuk yang sah untuk tipe operasinya; bila tidak ada, tanpa hint
(seperti D-105 (6)). Pesan tidak berubah.

- `+` `-` `*` dengan kedua operand satu tipe integer `uN` atau `iN`: teks bertipe tiga baris, tidak berubah. Untuk
  `usize`, baris saturasi tidak ditulis selama saturasi `usize` belum tersedia (§6.2):

  ```text
  src/main.gex:2:14: error[E0102]: Gear-X has no plain '+': choose what happens when a + b does not fit in usize
      hint: want the exact sum or an error?     write a +? b   (checked)
            want it to wrap around from 0?      write a +% b   (wrap)
  ```

  Kolom bentuk dan label tetap disejajarkan menurut pertanyaan terpanjang di baris yang ditulis.
- `/` `%` dengan satu tipe integer, termasuk `usize`: teks satu bentuk, tidak berubah.
- Kedua operand satu tipe float: `plain '+' operator is not allowed`, hint `use '+~' (IEEE arithmetic)` (begitu pula `-` `*` `/` dengan
  `-~` `*~` `/~`). `%` pada float tanpa hint: sisa bagi float belum ada (§6.3).
- Kedua operand satu tipe lain (`bool`, enum, struct, union, array, dan sebagainya): pesan yang sama, tanpa hint.
- Tipe operand berbeda, atau tipe tidak diketahui: teks lama, tidak berubah (`use '+%', '+|', '+?', or '+~'`; `/` `use '/?' or '/~'`;
  `%` `use '%?'`).
- `-x` (minus unary polos): `plain '-' operator is not allowed`, hint menurut tipe operand: signed integer
  `use '-?' (checked) or '-%' (wrap)`; unsigned integer dan `usize` `use '-%' (wrap)`; float dan tipe lain tanpa hint; tipe tidak
  diketahui `use '-?' (checked) or '-%' (wrap)`. (`-|` dan `-~` bukan operator unary, §6.7.)

Hint `E0201` untuk assignment majemuk (`x += 1`) dilaporkan parser sebelum tipe diketahui dan tidak berubah.

`^` selalu token operator biner; lexer tidak menebak posisinya dan tidak peka spasi. Satu-satunya pengecualian adalah urutan karakter
persis `^[blueprint]` (`E0105`). `^` di posisi prefix (`^x`) ditolak oleh parser (`E0232`, §6.4).

## 2.5 Literal

**Integer**

- Desimal `123`, heksadesimal `0xFF`, biner `0b1010`. Pemisah `_` boleh muncul **tepat satu**, di antara dua digit: `1_000`
  sah; `1_`, `1__0`, `0x_F`, `0xF_`, `0b_1` = `E0101`. (`_1` bukan literal angka: menurut §2.1 itu identifier yang sah, dan
  nama yang tidak dikenal dilaporkan `E0307`.) Awalan hanya huruf kecil `0x` dan `0b` (digit heksadesimal huruf
  besar atau kecil); `0XFF` dan `0B1` = `E0101`. Literal desimal tidak boleh diawali nol kecuali `0` itu sendiri (`007`, `0_7` =
  `E0101`; tidak ada oktal).
- Literal **tidak bertipe** sampai mendapat tipe dari konteks (§6.8). Nilainya **MUST** muat di tipe itu (`E0410`).
  Untuk `usize`, "muat" berarti muat di 32 bit, `[0, 4294967295]`, karena `usize` bisa 32 atau 64 bit (§7, D-105). Pesannya
  `literal value '4294967296' does not fit in usize (range [0, 4294967295])` dengan hint
  `usize may have only 32 bits on the target; use u64 for larger values`.
  Hint itu hanya untuk literal yang muat di `u64`, `[4294967296, 18446744073709551615]`. Literal negatif dan literal di atas
  `18446744073709551615` mendapat pesan rentang yang sama tanpa hint, seperti `u8` sampai `u64`:
  `literal value '-1' does not fit in usize (range [0, 4294967295])`.
  Untuk `f32` dan `f64` (§6.8), literal integer dibulatkan ke tipe itu seperti literal float (round-to-nearest-even), berapa pun
  panjangnya: `const g: f64 = 18446744073709551616;` bernilai 2^64, dan `const i: f32 = 16777217;` bernilai 16777216. Literal yang
  sesudah dibulatkan menjadi tak hingga = `E0410` dengan pesan literal float:
  `literal value '340282366920938463463374607431768211456' does not fit in f32 (its magnitude is above the largest finite f32)`.
- **Literal negatif:** token `-` yang langsung menempel (tanpa spasi) ke literal angka, di posisi awal ekspresi
  atau setelah operator/tanda baca, membentuk literal negatif: `-5`, `-0x10`, `-1.5`. Selain bentuk ini, `-` sendirian adalah `E0102`.

**Float**

- `digit+ "." digit+ [ ("e"|"E") ["+"|"-"] digit+ ]`, contoh `1.5`, `0.25`, `6.02e23`. Titik dan digit di kedua sisi wajib.
- Tidak ada literal `NaN` atau `inf`.
- Nilainya dibulatkan ke tipe dari konteks (round-to-nearest-even) dan **MUST** muat (`E0410`, D-105): literal yang sesudah dibulatkan
  menjadi tak hingga ditolak (`literal value '1.0e39' does not fit in f32 (its magnitude is above the largest finite f32)`), begitu pula
  literal bukan nol yang menjadi nol (`literal value '1.0e-50' does not fit in f32 (it would round to zero)`). Pembulatan biasa sah:
  `0.1`, dan nilai subnormal yang bukan nol. Literal yang ditulis nol (`0.0`, `-0.0`) sah. Aturan ini berlaku di semua posisi, termasuk `immune`.
- Nilai sesudah pembulatan langsung ke tipe adalah **satu-satunya** nilai literal: dipakai untuk `E0410`, untuk nilai `immune`, dan di
  program. Literal tidak pernah dibulatkan dua kali (misalnya ke `f64` lalu ke `f32`): `const a: f32 = 1.00000005960464477550;` bernilai
  1.00000011920928955078125, bukan 1.0; `340282356779733661637539395458142568447.0` sebagai `f32` adalah `f32` terbesar yang finite;
  titik tengahnya `340282356779733661637539395458142568448.0` dibulatkan ke genap, menjadi tak hingga, dan ditolak (`E0410`).

**Bool**: `true`, `false`.

**Karakter**: `'a'`, bertipe `u8`, hanya ASCII. Escape: `\n \t \r \0 \\ \' \"` dan `\xHH` (`HH` ≤ `7F`).

**String**: `"..."`, isi UTF-8, escape sama dengan karakter ditambah `\xHH` penuh (`00`–`FF`).
Tipe string literal ditentukan konteks (§8.4): `[]u8` atau `[N]u8` dengan `N` sama dengan jumlah byte persis.
Isinya disimpan di memori read-only statis.
Escape yang salah adalah satu `E0101` per escape. Di string literal posisinya adalah `\` escape itu, sehingga dua escape salah di satu string
dilaporkan di dua posisi. Pesannya `invalid escape sequence '\q'` untuk karakter yang tercetak, atau `invalid escape sequence: '\' followed by '\u200e'`
untuk karakter yang tidak tercetak, tanpa hint. `\x` yang tidak diikuti dua digit heksadesimal adalah `invalid hex escape in string literal` dengan hint
`write \x and two hex digits, \x00 to \xFF`, dan karakter sesudah `\x` tetap bagian string. Di literal karakter semua kesalahan dilaporkan di awal literal.
Escape salah di string tanpa hint, berbeda dari literal karakter, dicatat untuk v0.0.3 (RV-v0.0.2-25).

## 2.6 Komentar

- Hanya `//` sampai akhir baris.
- Tidak ada komentar blok dan tidak ada komentar bersarang.

## 2.7 Pemisah

- Statement dan deklarasi diakhiri `;` kecuali yang diakhiri blok `{ }` (fungsi, `type`, `if`, `match`, loop, `test`).
- Baris baru tidak punya arti. Tidak ada penyisipan `;` otomatis.
- Daftar (field, varian, argumen, elemen array) dipisah `,`. Koma di akhir daftar boleh.
