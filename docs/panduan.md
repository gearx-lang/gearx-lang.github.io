# Panduan Belajar Gear-X

Panduan ini disusun berurutan untuk mempelajari Gear-X dari proyek pertama hingga fitur `struct`, referensi parameter (`lend`), method (`Inject`), dan `enum`.

## Daftar Isi

- [1. Pendahuluan](#bab-1)
- [2. Proyek Pertama](#bab-2)
- [3. Tipe Data dan Variabel](#bab-3)
- [4. Fungsi](#bab-4)
- [5. Aritmatika dan Operator](#bab-5)
- [6. Percabangan dan Perulangan](#bab-6)
- [7. Penanganan Error](#bab-7)
- [8. Struct](#bab-8)
- [9. Referensi Parameter (`lend`)](#bab-9)
- [10. Modul dan Konstanta `immune`](#bab-10)
- [11. Method dan Blok `Inject`](#bab-11)
- [12. Enum dan Pencocokan `match`](#bab-12)

---

<a id="bab-1"></a>
## 1. Pendahuluan

Gear-X adalah bahasa pemrograman sistem tingkat rendah dengan compiler bernama `rotor`. Kode sumber `.gex` diterjemahkan menjadi kode sumber portabel lalu dikompilasi menjadi program biner native.

Gear-X mengutamakan perilaku yang tertulis jelas di kode sumber:
- Tidak ada konversi tipe angka secara diam-diam.
- Pilihan perilaku aritmatika (`+%`, `+|`, `+?`) ditulis langsung pada operator.
- Fungsi yang dapat gagal menuliskan kemungkinan error pada tipe kembalinya (`T ? E`).
- Referensi parameter (`lend` dan `lend mut`) terlihat baik pada deklarasi fungsi maupun pada tempat pemanggilan.

---

<a id="bab-2"></a>
## 2. Proyek Pertama

Setiap proyek Gear-X memiliki berkas konfigurasi `rotor.toml` dan folder `src/` yang memuat `main.gex`.

```toml
[package]
name = "app"
version = "0.1.0"

[build]
entry = "src/main.gex"
cc = "cc"
cflags = "-O2"
out = "build"
```

Program paling sederhana di `src/main.gex`:

```gex
use std;

pub fn main() -> void ? std.IoE {
    std.print("hello, gear-x\n")?;
}
```

Jalankan dengan perintah `rotor run .` atau bangun binernya dengan `rotor build .`. Lihat contoh dasar selengkapnya di [Materi Dasar Bahasa](docs-v0.0.1.html).

---

<a id="bab-3"></a>
## 3. Tipe Data dan Variabel

### 3.1 Integer, Boolean, dan Lebar Bit
Gear-X menyediakan:
- Integer unsigned dengan lebar bit presisi dari `u1` hingga `u64` (misalnya `u1`, `u8`, `u12`, `u16`, `u32`, `u64`).
- Integer signed `i8`, `i16`, `i32`, dan `i64`.
- Tipe `bool` (`true` dan `false`), `void`, serta `never`.

### 3.2 `const` dan `var`
Gunakan `const` untuk nilai yang tidak berubah dan `var` untuk variabel yang nilainya akan diubah.

### 3.3 Konversi Eksplisit (`widen`, `narrow`, `wrap`, `bitcast`)
Gear-X tidak mencampur tipe integer yang berbeda lebar secara otomatis:
- `widen(x)` — memperlebar tipe ke tipe yang mampu menampung seluruh rentang nilainya tanpa risiko kehilangan data.
- `narrow(x)` — memeriksa saat runtime apakah nilai muat di tipe tujuan, dan menghasilkan `ArithE` bila melampaui batas.
- `wrap(x)` — mengambil nilai modulo 2^N saat tipe tujuan lebih sempit, sama seperti perilaku `+%`.
- `bitcast(x)` — mempertahankan pola bit dengan menafsirkannya sebagai tipe bertanda atau tak bertanda yang lebarnya sama.

---

<a id="bab-4"></a>
## 4. Fungsi

Fungsi top-level bersifat privat secara default. Tambahkan `pub` untuk membuat fungsi dapat dipakai dari modul lain; tulis kata kunci `fn`, daftar parameter, dan tipe nilai kembali:

```gex
fn tambah(a: u32, b: u32) -> u32 {
    return a +% b;
}
```

Parameter biasa diterima sebagai salinan yang tidak dapat diubah langsung. Bila fungsi perlu mengubah data milik pemanggil, gunakan `lend mut`.

---

<a id="bab-5"></a>
## 5. Aritmatika dan Operator

Untuk penjumlahan, pengurangan, dan perkalian, Anda memilih sendiri perilaku saat terjadi *overflow*:
- **Wrapping (`+%`, `-%`, `*%`)** — nilai berputar pada batas lebar bit tipe tersebut.
- **Saturating (`+|`, `-|`, `*|`)** — nilai berhenti pada batas minimum atau maksimum tipe tersebut.
- **Checked (`+?`, `-?`, `*?`, `/?`, `%?`)** — mengembalikan hasil bertipe `T ? ArithE` yang dapat dipropagasi dengan `?` atau ditangani dengan `match`.

---

<a id="bab-6"></a>
## 6. Percabangan dan Perulangan

- `if` dapat dipakai sebagai pernyataan maupun ekspresi penghasil nilai (`const maks = if a > b { a } else { b };`).
- Perulangan tersedia melalui `while`, `loop` tanpa syarat, dan `for i: u64 in awal..akhir`.
- `break` dan `continue` dapat dipadukan dengan label (`outer: while ...`) untuk keluar dari perulangan bersarang.

---

<a id="bab-7"></a>
## 7. Penanganan Error

Fungsi yang dapat gagal mencantumkan tipe nilai dan set error dengan tanda `?`, misalnya `-> u32 ? ArithE`.
- Gunakan operator `?` di akhir ekspresi untuk meneruskan error ke pemanggil.
- Gunakan `match` dengan lengan `ok(nilai) => ...` dan `err(e) => ...` untuk menangani hasil secara langsung.

---

<a id="bab-8"></a>
## 8. Struct

`struct` mengelompokkan beberapa field bernama. Field bersifat privat secara default; tulis `pub` pada field yang boleh diakses dari modul lain. Pembuatan nilai `struct` wajib mengisi seluruh field secara eksplisit:

```gex
pub type Point struct {
    pub x: u64,
    pub y: u64,
}
```

Lihat contoh lengkap di [Struct, Referensi (lend), Method (Inject), dan Enum](docs-v0.0.2.html).

---

<a id="bab-9"></a>
## 9. Referensi Parameter (`lend`)

- `lend T` memberikan akses baca ke nilai pemanggil tanpa menyalin seluruh isi data.
- `lend mut T` memberikan akses ubah ke variabel milik pemanggil.
- Baik deklarasi parameter maupun tempat pemanggilan wajib menuliskan `lend` atau `lend mut` agar aliran perubahan data terlihat jelas.
- Referensi hanya berlaku selama pemanggilan; `lend` tidak dapat disimpan di field, binding lokal, atau tipe kembali.

---

<a id="bab-10"></a>
## 10. Modul dan Konstanta `immune`

- Berkas `.gex` lain di dalam `src/` dapat dipakai dengan `use nama_modul;`.
- `immune` mendeklarasikan konstanta tingkat modul yang dievaluasi saat kompilasi dan tidak dapat diubah saat runtime:

```gex
pub immune BATAS_MAKS: u64 = 1024;
```

---

<a id="bab-11"></a>
## 11. Method dan Blok `Inject`

Data (`struct`, `enum`, `union`) dideklarasikan terpisah dari fungsinya. Method dan fungsi terkait ditulis di dalam blok `Inject: NamaTipe { ... }`:
- Method baca memakai penerima `self: lend` dan dipanggil sebagai `obj.nama_method()`.
- Method yang mengubah nilai memakai penerima `self: lend mut` dan wajib dipanggil dengan awalan `mut`: `mut obj.nama_method()`.
- Fungsi terkait tanpa `self` dipanggil melalui nama tipe: `NamaTipe.nama_fungsi()`.

---

<a id="bab-12"></a>
## 12. Enum dan Pencocokan `match`

`enum` mendefinisikan daftar varian simbolik tertutup tanpa angka tersembunyi di baliknya:

```gex
pub type Mode enum { Auto, Manual, Off }
```

Nilai `enum` dibandingkan dengan `==` atau `!=` dan dicocokkan secara menyeluruh menggunakan `match`. Contoh lengkap tersedia di [Struct, Method Inject, dan Enum](docs-v0.0.2.html).
