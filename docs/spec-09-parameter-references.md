# 9. Referensi Parameter (`lend`)

v0.1 mendukung referensi **hanya sebagai parameter**. Karena referensi tidak bisa keluar dari pemanggilan,
pengecekannya cukup lokal di setiap call site.

| Parameter | Arti |
|---|---|
| `x: T` | Nilai di-copy |
| `x: lend T` | Akses baca. Tidak bisa diubah lewat `x` (`E0551`) |
| `x: lend mut T` | Akses tulis. Perubahan terlihat oleh pemanggil |

Aturan di call site:

1. Mode **MUST** ditulis dan cocok dengan parameter (`E0552`): `f(lend a)`, `f(lend mut b)`, `f(c)`.
2. Argumen `lend`/`lend mut` **MUST** berupa *place*: variabel, parameter, rantai field (`a.b.c`), atau indeks terbukti (`a[2]`). Bukan ekspresi sementara (`E0553`).
3. Akar place untuk `lend mut` **MUST** `var` lokal atau parameter `lend mut` (`E0550`).
4. **Eksklusif:** place yang dioper `lend mut` **MUST NOT** sama atau tumpang tindih (salah satu prefiks dari yang lain)
   dengan place lain yang dioper `lend` atau `lend mut` di panggilan yang sama (`E0554`).
   `f(lend mut a, lend a.x)` ditolak. `f(lend mut a, a.x)` diterima, karena `a.x` di-copy sebelum pemanggilan.
   Field yang berbeda tidak tumpang tindih: `f(lend mut p.x, lend p.y)` diterima; `f(lend mut p.a, lend p.a.b)` ditolak (`E0554`).
   Indeks di dalam place: dua indeks literal sama bila **nilainya** sama (`a[0]` dan `a[0x0]` tumpang tindih). Indeks yang bukan literal dianggap bisa
   bernilai berapa pun, jadi tumpang tindih dengan indeks apa pun di langkah yang sama: `f(lend mut a[0], lend a[i])`, `f(lend mut a[i], lend a[j])`, dan
   `mut a[0].f(lend a[i])` ditolak. Indeks di array yang berbeda tidak tumpang tindih: `f(lend mut a[0], lend b[i])` diterima. Teks place di pesan `E0554`
   menulis indeks literal seperti di sumber dan indeks lain sebagai `[]`: `exclusive borrow violation: 'a.[]' overlaps with 'a.[0]' in the same call`.
5. Parameter `lend` boleh diteruskan: `g(lend p)` untuk `p: lend T` atau `p: lend mut T`; `g(lend mut p)` hanya untuk `p: lend mut T`.

Larangan: `lend` **MUST NOT** muncul di tipe kembalian, field, binding lokal, atau elemen array (`E0555`).

Akses lewat parameter `lend`: langsung, `p.field`, `p[i]`. Tidak ada `.*` di lapisan bisnis.

Penerima fungsi `Inject` (§4.7) adalah argumen referensi pertama: `o.f()` = `f(lend o)`, `mut o.f()` = `f(lend mut o)`. Aturan 1 sampai 5 berlaku dengan kode yang sama.

**Urutan place yang dipinjam.** Place argumen `lend`/`lend mut`, termasuk penerima, dievaluasi seluruhnya (indeks dan rantai field) pada gilirannya dalam urutan argumen (§6.11). Alamat yang dipinjam tidak berubah walaupun argumen sesudahnya mengubah variabel yang dipakai di indeksnya: `f(lend a[i], g(lend mut i))` meminjam `a[i]` dengan `i` sebelum `g` dijalankan.
