# Materi Dasar Bahasa

## Daftar isi

- [1. Memulai](#1-memulai)
- [2. Leksikal dan literal](#2-leksikal)
- [3. Tipe dan batas nilai](#3-tipe)
- [4. Fungsi dan akhir body](#4-fungsi)
- [5. Binding dan nama](#5-binding)
- [6. Operator integer](#6-operator)
- [7. Bitwise, logika, dan presedensi](#7-shift-logika)
- [8. Konversi eksplisit](#8-konversi)
- [9. Kontrol alur dan label](#9-kontrol)
- [10. Main, never, dan panic](#10-panic)
- [11. Error, propagasi, dan match](#11-error)
- [12. Output standar](#12-output)
- [Lampiran A — Kode error](#lampiran-a--kode-error)

<a id="1-memulai"></a>

## 1. Memulai


Proyek memerlukan rotor.toml dan src/main.gex. Nama paket menentukan nama executable. `use std;` membuat output standar tersedia. Versi CLI 0.0.x mengikuti rilis yang diuji, bukan nomor draft spec.

**Sintaks.** Gunakan `pub fn main() -> void ? std.IoE` bila output dapat gagal. Nilai sukses `void` tidak perlu ditulis.

Contoh konfigurasi `rotor.toml`:

```toml
[package]
name = "qa"
version = "0.0.1"

[build]
entry = "src/main.gex"
cc = "/usr/bin/gcc"
cflags = "-O0"
out = "build"
```

**Contoh.**

```gex
use std;

pub fn main() -> void ? std.IoE {
    std.print("hello, gear-x\n")?;
    return;
}
```

stdout:

```text
hello, gear-x
```


Exit: `0`.

**Yang ditolak compiler.**

```gex
// expect: E0307
pub fn main() -> void ? std.IoE {
    std.print("x")?;
}
```

Pesan error compiler:

```text
src/main.gex:2:24: error[E0307]: module "std" is used without 'use std;'
    hint: add 'use std;' at the top of the file
```

**Di balik layar.** Kode hasil terjemahan membentuk shim main, memanggil fungsi Gear-X, lalu `_Exit(0)` pada sukses atau `_Exit(1)` pada error.


**Catatan.** Lima key konfigurasi build/paket yang diwajibkan harus ada; `out` di contoh ini selalu `build`. Nomor version adalah metadata paket.

<a id="2-leksikal"></a>

## 2. Leksikal dan literal


Identifier ASCII dan case-sensitive. File disimpan UTF-8 tanpa BOM; Unicode boleh berada di string dan komentar. Escape menyatakan byte secara eksplisit.

**Sintaks.** Karakter memakai petik tunggal, string memakai petik ganda. Komentar memakai `//`. Literal karakter selalu u8 ASCII. Angka boleh memakai satu `_` di antara dua digit.

**Contoh.**

```gex
use std;
pub fn main() -> void ? std.IoE {
    const code: u8 = '\x41';
    std.print("Halo, dunia: é\\n")?;
    std.print_uint(widen(code))?;
    std.print("\n")?;
}
```

stdout:

```text
Halo, dunia: é\n65
```


Exit: `0`.

**Yang ditolak compiler.**

```gex
// expect: E0101
pub fn main() -> void {
    const value: u8 = 1__0;
}
```

Pesan error compiler:

```text
src/main.gex:3:23: error[E0101]: '_' in 1__0 does not stand alone between two digits
    hint: write one '_' at a time, between two digits, as in 1_000 or 0xFFFF_FFFF
```

**Di balik layar.** String pada kode hasil terjemahan menyimpan byte dengan panjang eksplisit; byte NUL bukan penanda akhir output.


**Catatan.** Output di atas sengaja memuat dua karakter backslash dan n sebelum 65. File bukan UTF-8 masih diterima pada beberapa jalur: lihat QA-0.0.1-001; itu bug, bukan sintaks yang dibolehkan.

[Temuan UTF-8 QA-0.0.1-001](../findings/v0.0.1/QA-0.0.1-001.md).

<a id="3-tipe"></a>

## 3. Tipe dan batas nilai


uN tersedia untuk N=1..64; signed tersedia sebagai i8/i16/i32/i64. Tidak ada konversi implisit. Anotasi membuat rentang nilai dapat diperiksa sebelum runtime.

**Sintaks.** u7 berjangkauan 0..127, i8 berjangkauan -128..127. bool, void, dan never mempunyai peran berbeda dari integer.

**Contoh.**

```gex
use std;
pub fn main() -> void ? std.IoE {
    const bits: u7 = 127;
    const low: i8 = -128;
    std.print_uint(widen(bits))?; std.print("\n")?;
    std.print_int(widen(low))?; std.print("\n")?;
}
```

stdout:

```text
127
-128
```


Exit: `0`.

**Yang ditolak compiler.**

```gex
// expect: E0410
pub fn main() -> void {
    const value: u7 = 128;
}
```

Pesan error compiler:

```text
src/main.gex:3:23: error[E0410]: literal value '128' does not fit in u7 (range [0, 127])
```

**Di balik layar.** uN memakai wadah numerik yang sesuai dan pembatasan ke N bit pada operasi yang memerlukannya.


**Catatan.** Nilai literal di luar rentang ditolak sebelum kode hasil terjemahan dibangun. Pengujian numerik QA mencakup seluruh 68 tipe integer.

<a id="4-fungsi"></a>

## 4. Fungsi dan akhir body


Fungsi top-level bersifat privat secara default; tambahkan `pub` untuk membuatnya dapat dipakai dari modul lain. Fungsi bernilai harus mengembalikan nilai di semua jalur; void boleh mencapai akhir body sebagai sukses.

**Sintaks.** Parameter ditulis nama: T; hasil setelah ->. Nilai dari pemanggilan fungsi tidak boleh dibuang tanpa aturan yang mengizinkannya.

**Contoh.**

```gex
use std;
fn twice(value: u8) -> u8 { return value +% value; }
fn empty() -> void {}
pub fn main() -> void ? std.IoE { empty(); std.print_uint(widen(twice(9)))?; std.print("\n")?; }
```

stdout:

```text
18
```


Exit: `0`.

**Yang ditolak compiler.**

```gex
// expect: E0510
fn value(flag: bool) -> u8 { if flag { return 1; } }
pub fn main() -> void {
    
}
```

Pesan error compiler:

```text
src/main.gex:2:1: error[E0510]: function "value" must explicitly return a value along all execution paths
    hint: add return statement before the end of the function body
```

**Di balik layar.** Fungsi bernama di kode hasil terjemahan diberi prefiks paket/modul; fungsi privat (tanpa `pub`) menjadi static.


**Catatan.** Rekursi v0.0.1 tidak disertifikasi. RFC-003 masih draft pada commit ini; tidak ada E0512 yang aktif.

<a id="5-binding"></a>

## 5. Binding dan nama


const tidak dapat ditugasi ulang; var dapat. Keduanya wajib diinisialisasi. Larangan shadowing mencegah nama berubah arti diam-diam.

**Sintaks.** Gunakan `const nama: T = nilai;` atau `var nama: T = nilai;`. Assignment memakai `=`.

**Contoh.**

```gex
use std;
pub fn main() -> void ? std.IoE {
    const start: u16 = 4;
    var value: u16 = start;
    value = value +% 3;
    std.print_uint(widen(value))?; std.print("\n")?;
}
```

stdout:

```text
7
```


Exit: `0`.

**Yang ditolak compiler.**

```gex
// expect: E0502
pub fn main() -> void {
    const value: u8 = 1; value = 2;
}
```

Pesan error compiler:

```text
src/main.gex:3:26: error[E0502]: cannot assign to immutable 'const' binding "value"
```

**Di balik layar.** Binding menjadi nilai lokal pada kode hasil terjemahan; contoh ini tidak membutuhkan heap.


**Catatan.** Inferensi tipe memerlukan konteks yang jelas. Literal integer tanpa konteks tidak memiliki tipe bawaan.

<a id="6-operator"></a>

## 6. Operator integer


Pilihan overflow wajib ditulis: % untuk wrap, | untuk saturasi, ? untuk error. Pilihan tersebut mengubah hasil dan biaya.

**Sintaks.** Untuk tambah, kurang, kali: +% / -% / *%, +| / -| / *|, +? / -? / *?. Bagi dan sisa memakai /? dan %?.

**Contoh.**

```gex
use std;

fn explain(e: ArithE) -> void ? std.IoE {
    match e {
        Overflow => std.print("O\n")?,
        DivZero => std.print("D\n")?,
        NotFinite => std.print("N\n")?,
    }
}

pub fn main() -> void ? std.IoE {
    const value: u8 = 255;
    std.print_uint(widen(value +% 1))?; std.print("\n")?;
    std.print_uint(widen(value +| 1))?; std.print("\n")?;
    match (value +? 1) { ok(_) => std.print("unexpected\n")?, err(e) => explain(e)?, }
}
```

stdout:

```text
0
255
O
```


Exit: `0`.

**Yang ditolak compiler.**

```gex
// expect: E0102
pub fn main() -> void {
    const value: u8 = 1 + 2;
}
```

Pesan error compiler:

```text
src/main.gex:3:25: error[E0102]: plain '+' operator is not allowed
    hint: use '+%', '+|', '+?', or '+~'
```

**Di balik layar.** Wrap memakai aritmetika unsigned/mask; saturasi memakai helper pembatas; checked membawa tag error. Laporan QA menyertakan kode hasil terjemahan dan assembly fungsi u32.


**Catatan.** Huruf O pada contoh dicetak helper explain untuk ArithE.Overflow. Itu pilihan program contoh, bukan format error otomatis runtime.

<a id="7-shift-logika"></a>

## 7. Bitwise, logika, dan presedensi


Jumlah shift dibatasi oleh tipe sehingga pergeseran tidak bergantung pada aturan UB bahasa target. Operator logika memakai and, or, dan not agar niat terbaca.

**Sintaks.** Untuk u8, jumlah shift variabel harus u3. uN yang bukan pangkat dua hanya menerima jumlah literal yang berada dalam rentang. Campuran and/or perlu tanda kurung.

**Contoh.**

```gex
use std;
pub fn main() -> void ? std.IoE {
    const value: u8 = 128; const count: u3 = 1;
    std.print_uint(widen(value << count))?; std.print("\n")?;
    std.print_bool((true and not false) or false)?; std.print("\n")?;
}
```

stdout:

```text
0
true
```


Exit: `0`.

**Yang ditolak compiler.**

```gex
// expect: E0417
pub fn main() -> void {
    const value: u8 = 1; const amount: u8 = 1; const result = value << amount;
}
```

Pesan error compiler:

```text
src/main.gex:3:72: error[E0417]: shift count type mismatch: shifting u8 requires u3, got u8
```

**Di balik layar.** Shift kiri pada u8 dipotong kembali ke lebar delapan bit; contoh 128 << 1 menghasilkan 0.


**Catatan.** Operand kanan and/or tidak boleh berisi panggilan fungsi, termasuk fungsi yang tampak murni. Gunakan statement terpisah untuk evaluasi yang eksplisit.

<a id="8-konversi"></a>

## 8. Konversi eksplisit


Konversi implisit tidak diizinkan. widen menjamin semua nilai tipe sumber muat; narrow memeriksa nilai saat berjalan; wrap mengambil nilai modulo 2^N saat tipe tujuan lebih sempit; bitcast mempertahankan pola bit dengan tanda berbeda.

**Sintaks.** Tipe hasil ditentukan konteks, misalnya anotasi binding atau return. narrow mengembalikan hasil dengan ArithE dan wajib ditangani. wrap hanya sah bila tipe tujuan lebih sempit, sedangkan widen dan bitcast tidak bisa gagal.

**Contoh.**

```gex
use std;

fn explain(e: ArithE) -> void ? std.IoE {
    match e {
        Overflow => std.print("O\n")?,
        DivZero => std.print("D\n")?,
        NotFinite => std.print("N\n")?,
    }
}

fn small(value: u16) -> u8 ? ArithE { return narrow(value)?; }
pub fn main() -> void ? std.IoE {
    const negative: i8 = -1;
    const extended: i16 = widen(negative);
    const bits: u16 = bitcast(extended);
    std.print_uint(widen(bits))?; std.print("\n")?;
    match small(256) { ok(_) => std.print("unexpected\n")?, err(e) => explain(e)?, }
}
```

stdout:

```text
65535
O
```


Exit: `0`.

**Yang ditolak compiler.**

```gex
// expect: E0450
pub fn main() -> void {
    const value: u16 = 1; const result: u8 = widen(value);
}
```

Pesan error compiler:

```text
src/main.gex:3:46: error[E0450]: illegal widen conversion from 'u16' to 'u8'
    hint: widen is only legal when the target type is guaranteed to represent all source values without data loss
```

**Di balik layar.** Contoh i8(-1) ke u16 lewat widen lalu bitcast menghasilkan 65535. bitcast mempertahankan pola bit setelah sign-extension; untuk zero-extension, bitcast ke u8 lalu widen.


**Catatan.** wrap hanya sah bila tipe tujuan lebih sempit dari tipe sumber; bitcast hanya untuk integer bertanda dan tak bertanda dengan lebar bit yang sama. Matriks QA menguji seluruh 4.624 pasangan tipe.

<a id="9-kontrol"></a>

## 9. Kontrol alur dan label


Range mengevaluasi batas sekali dari kiri ke kanan. Label wajib membedakan tujuan break/continue pada loop bersarang.

**Sintaks.** for memakai interval setengah terbuka a..b. Loop dapat diberi `nama:`; tulis `break nama;` atau `continue nama;` untuk tujuan yang jelas.

**Contoh.**

```gex
use std;
pub fn main() -> void ? std.IoE {
    var total: u16 = 0;
    outer: for a: u8 in 0..3 {
        inner: for b: u8 in 0..4 {
            if b == 2 { continue inner; }
            if a == 2 { break outer; }
            total = total +% 1;
        }
    }
    std.print_uint(widen(total))?; std.print("\n")?;
}
```

stdout:

```text
6
```


Exit: `0`.

**Yang ditolak compiler.**

```gex
// expect: E0560
pub fn main() -> void {
    loop { loop { break; } }
}
```

Pesan error compiler:

```text
src/main.gex:3:19: error[E0560]: break in nested loop requires a label
    hint: specify target loop label: 'break label;'
```

**Di balik layar.** Kode hasil terjemahan menyimpan batas range dan menggunakan label untuk alur bersarang. Nilai checked disimpan sebelum digunakan di jalur berikutnya.


**Catatan.** Range kosong tidak menjalankan body. Loop tidak berujung diuji dengan timeout; timeout yang disengaja tidak dianggap exit normal program.

<a id="10-panic"></a>

## 10. Main, never, dan panic


panic berhenti segera, tanpa unwinding. Shim hosted dan panic memakai _Exit sehingga tidak memicu flush/atexit bahasa target.

**Sintaks.** panic adalah statement dengan kode u32. main wajib `pub`, tanpa parameter, dan boleh mengembalikan void, void ? E, atau never.

**Contoh.**

```gex
pub fn main() -> never {
    panic(0x2a);
}
```

stdout: kosong (0 byte).

stderr:

```text
panic: 0x0000002a at src/main.gex:2:5
```

Exit: `101`.

**Yang ditolak compiler.**

```gex
// expect: E0412
pub fn main() -> void {
    const value: u64 = 4294967297; panic(value);
}
```

Pesan error compiler:

```text
src/main.gex:3:42: error[E0412]: panic code must be u32, got u64
    hint: use wrap(value) or narrow(value) to convert u64 to u32
```

**Di balik layar.** Runtime menulis kode hex delapan digit beserta posisi sumber ke stderr, lalu `_Exit(101)`.


**Catatan.** Contoh ini sengaja exit 101. Nilai nonzero tidak selalu berarti pengujian gagal; keluaran harus dibandingkan dengan ekspektasi kasus.

<a id="11-error"></a>

## 11. Error, propagasi, dan match


Set error tertutup membuat jalur gagal terlihat. Operator ? hanya meneruskan set yang identik; match menangani cabang sukses dan gagal secara eksplisit.

**Sintaks.** Signature ditulis `-> T ? ArithE`. Pakai `(operasi)?` untuk propagasi atau `match hasil { ok(v) => ..., err(e) => ... }` untuk penanganan.

**Contoh.**

```gex
use std;

fn explain(e: ArithE) -> void ? std.IoE {
    match e {
        Overflow => std.print("O\n")?,
        DivZero => std.print("D\n")?,
        NotFinite => std.print("N\n")?,
    }
}

fn increment(value: u8) -> u8 ? ArithE { return (value +? 1)?; }
pub fn main() -> void ? std.IoE {
    match increment(254) { ok(value) => { std.print_uint(widen(value))?; std.print("\n")?; }, err(e) => explain(e)?, }
    match increment(255) { ok(_) => std.print("unexpected\n")?, err(e) => explain(e)?, }
}
```

stdout:

```text
255
O
```


Exit: `0`.

**Yang ditolak compiler.**

```gex
// expect: E0602
fn increment(value: u8) -> u8 ? ArithE { return (value +? 1)?; }
pub fn main() -> void {
    const value = increment(1);
}
```

Pesan error compiler:

```text
src/main.gex:4:19: error[E0602]: fallible result of type 'u8 ? ArithE' cannot be stored directly in a binding
    hint: handle immediately with '?', '?(Surface)', or 'match'
```

**Di balik layar.** Kode hasil terjemahan memakai struct hasil berisi nilai, tag error, dan is_err. Propagasi menjadi pemeriksaan flag dan return awal.


**Catatan.** main contoh memakai std.IoE, sehingga ArithE ditangani dengan match. Error set buatan pengguna dan surface belum disertifikasi pada v0.0.1.

<a id="12-output"></a>

## 12. Output standar


Output standar memakai fungsi bertipe. Program tidak menulis format string bahasa target. Kegagalan write menjadi std.IoE.WriteFailed.

**Sintaks.** std.print/std.eprint menerima string literal; std.print_uint menerima u64, std.print_int menerima i64, std.print_bool menerima bool. Perlebar integer lebih kecil secara eksplisit.

**Contoh.**

```gex
use std;
pub fn main() -> void ? std.IoE {
    std.print("ok=")?; std.print_bool(true)?; std.print("\n")?;
    std.eprint("catatan\n")?;
}
```

stdout:

```text
ok=true
```

stderr:

```text
catatan
```

Exit: `0`.

**Yang ditolak compiler.**

```gex
// expect: E0412
pub fn main() -> void {
    const value: u16 = 'A';
}
```

Pesan error compiler:

```text
src/main.gex:3:5: error[E0412]: type mismatch in binding "value": expected u16, got u8
```

**Di balik layar.** Runtime hosted memakai write berulang, menangani EINTR, write parsial, dan kegagalan. Formatter integer memakai buffer lokal dan snprintf terbatas.


**Catatan.** Contoh negatif berikut menunjukkan prasyarat tipe output: karakter selalu u8; menugaskannya langsung ke u16 tidak sah. Ia bukan kasus gagal write. Kegagalan write diuji di area system dan memory.

## Lampiran A — Kode error

Tabel ini memuat kode yang benar-benar teramati pada kasus negatif suite final. Ini bukan salinan seluruh katalog draft yang juga memuat fitur rilis berikutnya. Pesan dan posisi lengkap ada pada log setiap kasus; perubahan redaksi pesan tidak otomatis mengubah kontrak kode.

| Kode | Kasus contoh yang ditolak |
|---|---|
| E0101 | [negative/153_literal_0](../cases/v0.0.1/negative/153_literal_0/src/main.gex) |
| E0102 | [negative/143_operator_1](../cases/v0.0.1/negative/143_operator_1/src/main.gex) |
| E0103 | [negative/147_operator_5](../cases/v0.0.1/negative/147_operator_5/src/main.gex) |
| E0104 | [negative/149_operator_7](../cases/v0.0.1/negative/149_operator_7/src/main.gex) |
| E0105 | [negative/150_operator_8](../cases/v0.0.1/negative/150_operator_8/src/main.gex) |
| E0106 | [negative/151_block_comment](../cases/v0.0.1/negative/151_block_comment/src/main.gex) |
| E0231 | [negative/262_if_expression_no_else](../cases/v0.0.1/negative/262_if_expression_no_else/src/main.gex) |
| E0290 | [negative/180_reserved_pg](../cases/v0.0.1/negative/180_reserved_pg/src/main.gex) |
| E0301 | [negative/231_no_visibility](../cases/v0.0.1/negative/231_no_visibility/src/main.gex) |
| E0306 | [negative/209_builtin_top_u1](../cases/v0.0.1/negative/209_builtin_top_u1/src/main.gex) |
| E0307 | [negative/234_underscore_digit_identifier](../cases/v0.0.1/negative/234_underscore_digit_identifier/src/main.gex) |
| E0401 | [negative/138_unknown_u65](../cases/v0.0.1/negative/138_unknown_u65/src/main.gex) |
| E0403 | [negative/237_no_context](../cases/v0.0.1/negative/237_no_context/src/main.gex) |
| E0410 | [negative/001_u1_above_max](../cases/v0.0.1/negative/001_u1_above_max/src/main.gex) |
| E0412 | [negative/240_different_types](../cases/v0.0.1/negative/240_different_types/src/main.gex) |
| E0413 | [negative/242_numeric_condition](../cases/v0.0.1/negative/242_numeric_condition/src/main.gex) |
| E0416 | [negative/243_signed_shift](../cases/v0.0.1/negative/243_signed_shift/src/main.gex) |
| E0417 | [negative/244_shift_wrong_type](../cases/v0.0.1/negative/244_shift_wrong_type/src/main.gex) |
| E0450 | [negative/247_bad_widen](../cases/v0.0.1/negative/247_bad_widen/src/main.gex) |
| E0501 | [negative/250_no_initializer](../cases/v0.0.1/negative/250_no_initializer/src/main.gex) |
| E0502 | [negative/251_assign_const](../cases/v0.0.1/negative/251_assign_const/src/main.gex) |
| E0503 | [negative/210_builtin_local_u1](../cases/v0.0.1/negative/210_builtin_local_u1/src/main.gex) |
| E0510 | [negative/255_missing_return](../cases/v0.0.1/negative/255_missing_return/src/main.gex) |
| E0511 | [negative/256_never_fallthrough](../cases/v0.0.1/negative/256_never_fallthrough/src/main.gex) |
| E0520 | [negative/258_logical_call_rhs](../cases/v0.0.1/negative/258_logical_call_rhs/src/main.gex) |
| E0521 | [negative/259_mixed_logic](../cases/v0.0.1/negative/259_mixed_logic/src/main.gex) |
| E0522 | [negative/260_comparison_chain](../cases/v0.0.1/negative/260_comparison_chain/src/main.gex) |
| E0525 | [negative/261_discard_return](../cases/v0.0.1/negative/261_discard_return/src/main.gex) |
| E0560 | [negative/263_break_outside](../cases/v0.0.1/negative/263_break_outside/src/main.gex) |
| E0601 | [negative/270_try_non_result](../cases/v0.0.1/negative/270_try_non_result/src/main.gex) |
| E0602 | [negative/271_unhandled_result](../cases/v0.0.1/negative/271_unhandled_result/src/main.gex) |
| E0603 | [negative/273_try_wrong_set](../cases/v0.0.1/negative/273_try_wrong_set/src/main.gex) |
| E0605 | [negative/274_try_in_infallible](../cases/v0.0.1/negative/274_try_in_infallible/src/main.gex) |
| E0610 | [negative/275_match_missing_arm](../cases/v0.0.1/negative/275_match_missing_arm/src/main.gex) |
| E0611 | [negative/276_match_duplicate_arm](../cases/v0.0.1/negative/276_match_duplicate_arm/src/main.gex) |
| E0612 | [negative/277_match_wildcard](../cases/v0.0.1/negative/277_match_wildcard/src/main.gex) |
| E0620 | [negative/280_return_error_wrong_set](../cases/v0.0.1/negative/280_return_error_wrong_set/src/main.gex) |
| E0701 | [driver/001_missing_name](../cases/v0.0.1/driver/001_missing_name/src/main.gex) |
| E0702 | [driver/006_unknown_key](../cases/v0.0.1/driver/006_unknown_key/src/main.gex) |
| E0703 | [driver/009_cc_absent](../cases/v0.0.1/driver/009_cc_absent/src/main.gex) |
| E0704 | [driver/011_entry_absent](../cases/v0.0.1/driver/011_entry_absent/src/main.gex) |
| E0705 | [negative/281_private_main](../cases/v0.0.1/negative/281_private_main/src/main.gex) |
| E0706 | [driver/010_cc_rejects](../cases/v0.0.1/driver/010_cc_rejects/src/main.gex) |

