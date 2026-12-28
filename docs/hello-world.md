# Hello World

Halaman ini menunjukkan cara membuat dan menjalankan proyek Gear-X pertama Anda.

## 1. Menyiapkan Struktur Proyek

Setiap proyek Gear-X memiliki berkas konfigurasi `rotor.toml` di akar proyek dan folder `src/` untuk seluruh kode sumber `.gex`. Berkas utama yang dirujuk oleh konfigurasi adalah `src/main.gex`.

```text
hello/
├── rotor.toml
└── src/
    └── main.gex
```

Folder `src/` wajib ada karena seluruh berkas `.gex` proyek disimpan di sana, bukan di akar proyek.

## 2. Mengisi `rotor.toml`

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

## 3. Menulis Program Hello World

Buat berkas `src/main.gex`:

```gex
use std;

pub fn main() -> void ? std.IoE {
    std.print("Hello, World!\n")?;
}
```

`std.print` dapat gagal, sehingga fungsi `main` menuliskan kemungkinan error `std.IoE` pada tipe kembaliannya dan pemanggilan ditandai dengan `?`.

## 4. Menjalankan Program

Jalankan proyek dari folder `hello`:

```bash
rotor run .
```

Output:

```text
Hello, World!
```

Untuk membangun binernya saja, gunakan `rotor build .`. Program hasil kompilasi berada di `build/bin/hello`, sedangkan kode sumber portabel hasil terjemahan dapat dilihat di `build/gen/`.

## 5. Menambah Berkas di `src/`

Semua kode sumber proyek tetap berada di dalam `src/`. Berkas `.gex` lain dapat ditambahkan ke folder tersebut dan dipakai sebagai modul dengan `use nama_modul;` dari `src/main.gex`, tanpa menuliskan ekstensi berkas. Titik masuk program tetap mengikuti `entry` pada `rotor.toml`, yaitu `src/main.gex`.
