# Instalasi Gear-X

Compiler Gear-X bernama `rotor`. Compiler ini menerjemahkan kode sumber `.gex` menjadi kode sumber portabel, lalu memanggil compiler sistem di sistem Anda untuk menghasilkan program biner.

## 1. Kebutuhan Sistem

- **Sistem Operasi:** Linux (`x86_64`) adalah target utama saat ini. Windows melalui WSL2 hanya jalan pintas; build native Windows belum tercakup.
- **Compiler sistem:** GCC (minimal versi 9) atau Clang (minimal versi 10).
- **Toolchain build:** Minimal versi 1.22 (lihat `go.mod`).
- **Perkakas build:** `git` dan `make`.

> [!WARNING]
> **Catatan jujur:** Pengembangan dan build saat ini masih difokuskan untuk Linux `x86_64` terlebih dahulu karena Gear-X masih eksperimental. Platform dan arsitektur lain, termasuk Windows (dengan atau tanpa WSL2), belum teruji atau terjamin dan bisa rusak tanpa pemberitahuan.

[!HELP] Menemukan masalah? [Bantu kami di GitHub](gearx://github).

## Versi Saat Ini (0.0.3)

| OS | Arsitektur | Status |
|:---:|---|---|
| **Linux** | `x86_64` | ✅ Live |
| | ARM | 🚧 Sedang dikerjakan |
| **Windows** | `x86_64` | ⚠️ Tidak stabil, tetapi bisa berjalan |
| | ARM | ❌ Jangan digunakan |
| **BSD** | `x86_64` | ❌ Jangan digunakan |
| | ARM | ❌ Jangan digunakan |
| **macOS** | `x86_64` | ❌ Jangan digunakan |
| | ARM | ❌ Jangan digunakan |
| **Tanpa OS (bare-metal)** | — | ⏳ Sedang dikerjakan |

## 2. Membangun `rotor` dari Source

Target `build` pada Makefile membangun `rotor` dari source proyek.

```bash
git clone https://example.org/gearx.git
cd gearx
make build
```

Perintah tersebut menghasilkan binary di `bin/rotor` (di Windows native: `bin/rotor.exe`). Periksa apakah binary `rotor` sudah siap dijalankan:

```bash
./bin/rotor --version
```

Output:

```text
rotor 0.0.3
```

Opsional, jalankan test atau pemeriksaan lengkap proyek:

```bash
make test
make check
```

`make check` menjalankan pemeriksaan hiddenchars, pemeriksaan format, analisis statis, lalu seluruh test. Makefile tidak menyediakan target `install`; jalankan `./bin/rotor` langsung atau salin binary ke direktori yang ada di `PATH`, misalnya:

```bash
sudo install -m 755 bin/rotor /usr/local/bin/rotor
```

## 3. Membuat Proyek Pertama

Buat satu folder proyek yang berisi berkas konfigurasi `rotor.toml` dan folder `src/`:

```text
hello/
├── rotor.toml
└── src/
    └── main.gex
```

Isi `rotor.toml`:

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

Isi `src/main.gex`:

```gex
use std;

pub fn main() -> void ? std.IoE {
    std.print("let's build and soar 🚀\n")?;
}
```

## 4. Menjalankan Program

Gunakan `rotor run` untuk membangun sekaligus menjalankan program, atau `rotor build` untuk menghasilkan binary saja:

```bash
rotor run ./hello
```

Output:

```text
let's build and soar 🚀
```

Hasil kompilasi disimpan di dalam folder `build/bin/hello`, sedangkan kode sumber portabel hasil terjemahannya dapat dilihat di `build/gen/`.
