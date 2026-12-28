# 12. Library standar, test, `rotor.toml`, CLI

## 12.1 `std` (`use std;`)

| Fungsi | Arti |
|---|---|
| `std.print(s: []u8) -> void ? IoE` | Tulis ke stdout, apa adanya |
| `std.eprint(s: []u8) -> void ? IoE` | Tulis ke stderr |
| `std.print_int(v: i64) -> void ? IoE` | Desimal, contoh `-42` |
| `std.print_uint(v: u64) -> void ? IoE` | Desimal |
| `std.print_float(v: f64, decimals: u4) -> void ? IoE` | `decimals` 0–15, dibatasi oleh tipe `u4`. `NaN` dicetak `nan`, tak hingga `inf` / `-inf` |
| `std.print_bool(v: bool) -> void ? IoE` | `true` / `false` |
| `pub type IoE error { WriteFailed }` | |

- Tidak ada newline otomatis dan tidak ada format string. Tidak ada `printf`.
- Untuk `i32`: `std.print_int(widen(x))?`.

## 12.2 Test (`use std.testing;`)

```gex
use std.testing;

test "add wraps at max" {
    const x: u8 = 255;
    testing.expect(x +% 1 == 0)?;
}
```

- `testing.expect(cond: bool) -> void ? TestE`, dengan `pub type TestE error { Failed }`.
- Blok `test "nama" { ... }` hanya di top-level. Body-nya berperilaku seperti fungsi `-> void ? testing.TestE`.
- Nama test **MUST** unik dalam satu modul (`E0311`).
- `rotor test` menjalankan **setiap test di proses terpisah**, supaya `panic` di satu test tidak menghentikan yang lain.
- Format output (wajib persis, terurut berdasarkan modul lalu nama):

  ```text
  ok   main: add wraps at max
  FAIL main: divide by zero (testing.TestE.Failed)
  FAIL math: overflow check (panic 0x00000021)

  2 passed, 1 failed
  ```

- Kode keluar `rotor test`: 0 kalau semua lolos, 1 kalau ada yang gagal.

## 12.3 `rotor.toml`

Subset TOML yang sangat kecil: `[section]`, `key = "string"`, dan komentar `#`. Tipe lain tidak ada.

```toml
[package]
name = "hello"
version = "0.1.0"

[build]
entry = "src/main.gex"
cc = "cc"
cflags = "-O2"
out = "build"
```

- **Semua key di atas wajib** (`E0701`). Tidak ada nilai default yang ditebak.
- Key atau section yang tidak dikenal = `E0702`.
- `cflags` boleh string kosong. Rotor memecahnya di spasi dan meneruskan setiap bagian apa adanya sebagai argumen `cc`, tanpa shell. Jaminan bahasa bahwa
  arti program tidak bergantung pada mode build berlaku untuk flag optimasi dan debug biasa: `-O0`, `-O1`, `-O2`, `-O3`, `-Os`, dan `-g`. Flag lain bisa
  mengubah arti program (misalnya `-ffast-math` atau `-D`). Rotor tidak menolak flag mana pun, tetapi memberi peringatan untuk
  flag di tabel di bawah.
- **Peringatan `cflags`.** Tepat sebelum memanggil compiler sistem, yaitu hanya untuk program tanpa error, rotor membaca token `cflags` (pemecahan
  yang sama dengan argumen `cc`) dan menulis satu peringatan ke stderr untuk setiap token di tabel, menurut urutan kemunculan pertama; teks token yang
  sama hanya sekali. Kode keluar, stdout, kode hasil terjemahan, dan argumen `cc` tidak berubah; build tetap berjalan, dan `E0706` dicetak sesudah peringatan
  bila compiler sistem menolak kode hasil terjemahan. Bentuknya (token dikutip seperti `cflags = %q` di `E0706`):

  ```text
  rotor.toml: warning[W0701]: cflags has "-ffast-math", which can change floating-point results
      hint: rotor passes cflags to the system compiler as they are; the language guarantees hold only with -O0, -O1, -O2, -O3, -Os and -g
  ```

  Hint sama untuk semua peringatan. Huruf besar dan kecil dibedakan; `…` berarti awalan, selain itu token harus sama persis. Satu token paling banyak
  satu peringatan; `W0701` diperiksa lebih dulu. Token yang membatalkan token sebelumnya (`-ffast-math -fno-fast-math`) tidak menghapus peringatan, dan
  rotor tidak mengenali jenis compiler sistem.

  | Kode | Token | Alasan di pesan (`which ...`) |
  |---|---|---|
  | `W0701` | `-ffast-math`, `--fast-math`, `-Ofast`, `-funsafe-math-optimizations`, `-ffinite-math-only`, `-ffp-model=fast`, `-ffp-model=aggressive`, `-fassociative-math`, `-freciprocal-math`, `-fno-signed-zeros`, `-fno-honor-nans`, `-fno-honor-infinities`, `-fexcess-precision=fast` | `can change floating-point results` |
  | `W0701` | `-ffp-contract=on`, `-ffp-contract=fast`, `-std=gnu…`, `--std=gnu…`, dan `--std` yang diikuti token berawalan `gnu` (keduanya dikutip bersama, `"--std gnu11"`) | `lets the system compiler fuse floating-point operations` |
  | `W0701` | `-mdaz-ftz` | `flushes subnormal floating-point values to zero` |
  | `W0701` | `-fsingle-precision-constant` | `rounds f64 constants to f32` |
  | `W0701` | `-mfpmath=…` dengan nilai selain `sse`, `-mno-sse`, `-mno-sse2`, `-m32` | `can compute floating-point operations with more precision than their type` |
  | `W0701` | `-fexec-charset=…` | `can change the bytes of strings` |
  | `W0701` | `-fsanitize=…` yang daftarnya memuat `float-divide-by-zero` | `reports float division by zero, which has a defined result, as an error` |
  | `W0701` | `-D…`, `-U…` | `can change the generated target code before it is compiled` |
  | `W0702` | token yang tidak diawali `-` (berkas masukan tambahan, berkas respons `@…`); token yang diawali `-I…`, `-i…`, `-B…`, `-L…`, `-l…`, `-T…`, `-X…`, `-Wp,…`, `-Wa,…`, `-Wl,…`, `--config…`, `-specs…`, `--specs…`, `--sysroot…`; token `-nostdinc`, `-nostdlib`, `-nostartfiles`, `-nodefaultlibs`, `-nolibc` | `brings in files, code or options that rotor does not check` |

  Tidak diperingatkan: flag yang dijamin di atas, flag lain di luar tabel (misalnya `-Wall`, `-march=native`, `-ffp-contract=off`), dan
  anggota keluarga fast-math yang tidak mengubah apa pun di v0.1 (`-fno-math-errno`, `-fno-trapping-math`, `-fcx-limited-range`, `-fapprox-func`).
  Rotor hanya membaca teks `cflags`: flag dari skrip pembungkus `cc`, berkas konfigurasi bawaan compiler sistem, dan variabel lingkungan tidak terlihat.
  Peringatan ini bukan batas keamanan; model kepercayaan di bawah tidak berubah.
- **Model kepercayaan.** `rotor.toml` dipercaya seperti Makefile: `rotor build` menjalankan program `cc` dengan `cflags` milik
  proyek, dan `rotor run` menjalankan biner proyek. Membangun proyek berarti mempercayai `rotor.toml` dan sumbernya; periksa keduanya sebelum membangun
  proyek orang lain.
- `build.out` **MUST** path relatif ke folder proyek, tanpa segmen `..` dan tanpa awalan `/` atau huruf drive (`E0701`). Tidak ada segmen yang diawali
  `-` atau `@` (`E0701`, pesan yang menjelaskan bahwa compiler sistem membacanya sebagai opsi atau berkas respons,
  hint sama dengan aturan `..`). Setiap path berkas yang rotor tulis di argumen `cc` diawali `/` atau `./`, jadi tidak pernah dibaca sebagai opsi atau berkas
  respons, juga bila folder di `rotor build <dir>` diawali `-` atau `@`. Teks yang dicetak rotor sendiri (`rotor: built ...`, diagnostik) tidak berubah.
- Kalau compiler sistem menolak kode yang dihasilkan, `rotor build` melaporkan `E0706` dan mencetak keluaran compiler sistem apa adanya beserta
  `cc` dan `cflags` yang dipakai, dengan hint yang menjelaskan bahwa kegagalan bisa berasal dari bug rotor atau batas compiler sistem (misalnya program yang sangat besar atau sangat bersarang) dan meminta pengguna melaporkannya. Rotor tidak menebak sebabnya dari keluaran compiler sistem. Kegagalan itu bukan ICE, karena penyebabnya bisa `cflags` user
  (misalnya `-Werror`) atau batas compiler sistem itu sendiri.

## 12.4 CLI `rotor`

| Perintah | Arti |
|---|---|
| `rotor build <dir>` | Compile proyek di `<dir>`. Hasil: biner `<out>/bin/<name>`, dan kode hasil terjemahan di `<out>/gen/` (`<name>.gex.c`, `gx_rt.c`, `gx_rt.h`, `gx_std.h`) |
| `rotor run <dir>` | `build`, lalu jalankan binary. Kode keluar diteruskan. Program yang dihentikan sinyal N: rotor mencetak `rotor run: program killed by signal N` ke stderr dan keluar dengan kode 128 + N, seperti shell |
| `rotor test <dir>` | Compile dan jalankan semua blok `test` (§12.2) |
| `rotor --version` | Cetak `rotor 0.1.0-draft` |

- Argumen `<dir>` wajib (tulis `.` untuk folder saat ini). Tidak ada pencarian `rotor.toml` ke folder induk.
- **Berkas masukan.** `rotor.toml` dan setiap berkas sumber **MUST** berkas biasa; pipa, perangkat, dan soket adalah `E0707`, ditolak sebelum dibuka.
  Symlink ke berkas biasa diterima.
- **Pohon keluaran.** Setiap komponen jalur dari folder proyek sampai `<out>`, serta `<out>/gen` dan `<out>/bin`, yang berupa symlink adalah `E0708`, tanpa menulis apa pun. Berkas hasil dihapus lebih dulu, lalu
  dibuat baru; rotor tidak pernah menulis lewat symlink atau hard link. Balapan dengan proses lain yang mengubah folder pada saat yang sama tidak dicakup.
- Nama paket `gen`, `bin`, dan `gx_rt` sah: biner dan kode hasil terjemahan tidak berbagi direktori induk, dan berkas hasil terjemahan program berakhiran `.gex.c`.
- `rotor expand` dicadangkan: mencetak `expand is not available in v0.1` dan keluar dengan kode 2.
