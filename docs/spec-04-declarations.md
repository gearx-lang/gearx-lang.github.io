# 4. Deklarasi

**Visibilitas.** Item top-level (`fn`, `type`, `immune`, `surface`) tanpa `pub` adalah **privat**: hanya bisa dipakai di modulnya;
dari modul lain = `E0305`. `pub` membuatnya bisa dipakai modul lain. Aturan yang sama berlaku untuk fungsi blok `Inject` (§4.7) dan field
struct (§4.2).

- `use`, `test`, `Inject:`, dan penanda domain `#[...]` tidak punya visibilitas: `pub` di depannya = `E0201` dengan hint
  `use, test, Inject, and #[...] have no visibility; remove pub`.
- Varian dan isinya (payload union, field payload set error) tidak punya visibilitas sendiri; mereka mengikuti visibilitas tipenya.
  `pub` di depan varian atau field payload = `E0201` dengan hint `the data of a variant follows the visibility of its type`.
- `pb` dan `pv` di awal item atau field = `E0201` dengan hint `items are private by default; write pub for a public item` (§2.2).

Default privat adalah **pengecualian** dari prinsip "tidak ada default" (literal struct tanpa nilai default §6.10, `var` wajib
diinisialisasi `E0501`, `rotor.toml` tanpa nilai bawaan `E0701`). Ia sah karena default-nya paling membatasi dan kesalahannya selalu
tertangkap saat compile (`E0305`). Ia bukan preseden untuk default lain.

## 4.1 Fungsi

```gex
pub fn name(a: T, b: lend U, c: lend mut V) -> R { ... }
pub fn name(...) -> R ? E { ... }
```

- Tipe kembalian **MUST** ditulis, termasuk `-> void`.
- Fungsi `-> void` dan `-> void ? E` boleh berakhir tanpa `return;`. Mencapai akhir body sama dengan `return;`:
  sukses, tanpa nilai.
- Fungsi bernilai (`-> T`, `-> T ? E`) **MUST** `return` di setiap jalur. Jalur yang bisa mencapai akhir body = `E0510`.
- Fungsi `-> never` **MUST NOT** bisa mencapai akhir body atau `return` (`E0511`).
- Aturan ini berlaku juga untuk `main` (§11.6): `main -> void` dan `main -> void ? E` boleh berakhir tanpa `return;`.
- Tidak ada overloading, parameter default, atau variadic.
- Tipe parameter **MUST NOT** `void` atau `never`, juga lewat elemen array atau slice (`E0426`, §3.1; posisi: nama parameter, atau `[` array atau slice).
  Satu tanda tangan melaporkan paling banyak satu error tipe, menurut urutan ini: error tipe lain (`E0401`) lebih dulu, lalu `E0426` di tipe kembalian,
  lalu parameter dari kiri.
- Fungsi top-level dipanggil `name(...)` atau `module.name(...)`. Fungsi milik tipe ditulis di blok `Inject` dan dipanggil `o.f(...)`, `mut o.f(...)`, atau `Tipe.f(...)` (§4.7, §6.10).

## 4.2 Struct

```gex
pub type User struct {
    pub id: u32,
    name_len: u8,
}
```

- Field tanpa `pub` privat: hanya bisa dibaca atau ditulis dari modul yang sama; dari modul lain = `E0305`.
- Struct **MUST** punya paling sedikit satu field (`E0421`); `struct { }` ditolak.
- Nama field **MUST** unik dalam satu struct (`E0422`; pesan menyebut lokasi field pertama).
- Nama field **MUST NOT** sama dengan nama di tabel nama bawaan §5.1 (`E0423`; untuk `trunc` dengan hint §5.1). `IoE` tidak ada di tabel itu (milik `std`, §11) dan sah sebagai nama field. Nama **varian** (enum, union, error) tidak terkena aturan ini, kecuali `ok` dan `err` (§10.6); nama **field payload error** terkena. Keyword (§2.2, termasuk `void` dan `never`) tidak bisa menjadi nama field sama sekali: parser menolaknya lebih dulu dengan `E0201`, kata cadangan penuh dengan `E0290` (§2.3).
- Tipe field **MUST NOT** `[]T` (`E0530`).
- Tipe field **MUST NOT** `void` atau `never` (`E0426`, RFC-011): keduanya tidak punya nilai yang bisa disimpan. Diperiksa saat deklarasi, juga bila struct tidak pernah dipakai.
- Di v0.0.2 tipe field **MUST NOT** array `[N]T` dan **MUST NOT** struct atau union yang memuat array secara langsung atau tidak langsung (`E0424`: "array di dalam tipe komposit tersedia di v0.0.3"). Larangan ini sementara; ia dibuka di v0.0.3.
- Struct **MUST NOT** berisi dirinya sendiri secara langsung atau tidak langsung, termasuk lewat union (`E0420`; struct `S { u: U }` dengan union `U { S1: S }` = `E0420`). Semua larangan deklarasi di atas diperiksa saat deklarasi, bukan saat dipakai.
- Tipe field `pub` **MUST** tipe `pub` (`E0312`: "jadikan tipe itu pub, atau jadikan field ini privat"). Field privat boleh bertipe privat.
- Field `pub` boleh dibaca dan ditulis dari modul lain, walau struct punya field privat.
- **Literal struct yang punya paling sedikit satu field privat hanya boleh ditulis di modul pemilik struct itu** (`E0432`; pesan menyebut field privat yang menghalangi dan menyarankan fungsi `pub` pembuat, mis. `order.new_order(...)`). Struct yang semua field-nya `pub` boleh dibuat literal di mana saja. Menyalin seluruh nilai (`p = q`, `p = f()`) tidak terkena larangan ini.
- Sintaks `align(N)` ditulis tepat sesudah `struct`: `pub type S struct align(16) { ... }` (`align` kata kontekstual, bukan keyword). Di v0.0.2 parser mengenalinya dan compiler menolaknya dengan `E0290` ("align tersedia di v0.0.3"). Compiler tidak pernah mengurutkan ulang field.

## 4.3 Enum

```gex
pub type Mode enum { Auto, Manual, Off }

pub fn label(m: Mode) -> u32 {
    return match m {
        Auto => 1,
        Manual => 2,
        Off => 3,
    };
}
```

- `enum` adalah pilihan tertutup **tanpa data dan tanpa nilai angka** yang terlihat. Tidak ada konversi enum ↔ integer atau `bool` (§6.7), juga tidak lewat `widen`/`narrow`/`wrap`/`bitcast`. Ukuran dan representasi di memori tidak dijamin (§3.4; `layout` di blueprint).
- Minimal satu varian: enum kosong = `E0421`. Nama varian ganda = `E0422`. Nama varian `PascalCase` menurut konvensi; nama varian tidak terkena larangan nama bawaan (§5.1). Varian bernama `ok` atau `err` = `E0423` dengan hint `ok/err are reserved for result patterns; choose another variant name`, diperiksa saat deklarasi, juga bila enum tidak dipakai.
- Nilai ditulis `Mode.Auto`; dari modul lain `m.Mode.Auto` (enum `pub`). Varian yang tidak ada = `E0425`.
- Operator: hanya `==` dan `!=`, dan hanya bila kedua sisi bertipe enum yang **sama**: enum berbeda atau integer = `E0412`. Operator lain tidak berlaku untuk enum.
- Enum adalah tipe nilai: boleh menjadi tipe `const`/`var`, field struct, parameter (salinan, `lend`, `lend mut`), kembalian, payload error, dan `immune` (§4.6). Array of enum mengikuti batasan array v0.0.2.
- Enum privat **MUST NOT** muncul di signature atau field `pub` (`E0312`, aturan A3).
- `match` atas enum: §10.6. Fungsi milik enum: §4.7.

## 4.4 Union

```gex
pub type Cmd union {
    Set: SetCmd,
    Target: i32,
    Status: void,
}
```

- `union` adalah pilihan tertutup: setiap varian membawa tepat satu nilai dari tipenya, atau tidak membawa data (`void`). Ukuran dan representasi di memori tidak dijamin (§3.4; `layout` di blueprint).
- **Deklarasi** diperiksa saat deklarasi, juga bila union tidak pernah dipakai:
  - minimal satu varian; union kosong = `E0421`;
  - nama varian ganda = `E0422` (pesan menyebut "variant" dan lokasi yang pertama);
  - union **MUST NOT** memuat dirinya sendiri, langsung (`L { Next: L }`) atau tidak langsung lewat struct atau union lain (`E0420`);
  - di v0.0.2 tipe varian **MUST NOT** array `[N]T` atau struct/union yang memuat array (`E0424`, sementara sampai v0.0.3, D-059);
  - tipe varian **MUST NOT** `never` (`E0426`); `void` hanya berarti "varian tanpa data";
  - tipe varian **MUST NOT** `[]T` (`E0530`);
  - union `pub` **MUST NOT** punya varian bertipe privat (`E0312`, aturan A3 RFC-006);
  - varian bernama `ok` atau `err` = `E0423` dengan hint `ok/err are reserved for result patterns; choose another variant name`.
- Nama varian `PascalCase` menurut konvensi, tidak dipaksa (sama dengan enum); nama varian tidak terkena larangan nama bawaan (§5.1), kecuali `ok` dan `err` (di atas). Tidak ada larangan tambahan karena nama keluaran: backend menjaga nama keluaran tidak bentrok, jadi varian bernama `tag`, `payload`, `Tag`, `None`, `p_Set`, dan `Set` boleh ada dalam satu union.
- **Konstruksi:** `Cmd.Set(x)`, `Cmd.Target(2500)`; varian `void`: `Cmd.Status` tanpa kurung. Dari modul lain: `m.Cmd.Set(x)`, `m.Cmd.Status`, hanya untuk union `pub` (union privat modul lain = `E0305`).
  - Argumen **MUST** bertipe persis tipe varian; tidak ada konversi implisit (`E0412`; literal yang tidak muat = `E0410`).
  - Jumlah argumen **MUST** sesuai varian (`E0412`, sama dengan panggilan fungsi yang jumlah argumennya salah): varian berdata tanpa argumen (`Cmd.Set`), varian `void` dengan argumen (`Cmd.Status(1)`), atau lebih dari satu argumen (`Cmd.Set(1, 2)`). Pesannya memakai satu pola, `variant Set of union Cmd ...`.
  - Payload bukan referensi: `Cmd.Set(lend x)` = `E0552` (§9 aturan 1).
  - Argumen dievaluasi tepat sekali, sebelum union dibuat. Union menyimpan **salinan**: mengubah variabel asal sesudahnya tidak mengubah union.
  - Varian yang tidak ada (`Cmd.Nope(1)`, `Cmd.Nope`, `m.Cmd.Nope`) = `E0425`.
- Isi union hanya bisa dibaca lewat `match` (§10.6). Akses langsung `c.Set` = `E0412` (hint: `the data of a union is read with match`).
- Union adalah tipe nilai: boleh menjadi tipe `const`/`var`, field struct, payload union lain, parameter (salinan, `lend`, `lend mut`), kembalian, payload error, dan `immune` (§4.6). `var` bertipe union boleh diganti seluruhnya (`c = Cmd.Status;`). Array of union mengikuti batasan array v0.0.2.
- Operator: tidak ada. `==`/`!=` atas union = `E0414`.
- `match` atas union: §10.6. Fungsi milik union: §4.7.

## 4.5 Set error

Lihat §11.1.

## 4.6 `immune`

```gex
pub immune MAX_USERS: u32 = 1_000;
pub immune ORIGIN: Point = Point { x: 0, y: 0 };
```

- Hanya di top-level. `immune` di dalam fungsi = `E0201` dengan hint `immune is top-level only; inside a function use const`.
- Nilainya **MUST** bisa dihitung saat kompilasi (`E0440`): literal, `immune` lain, field sebuah `immune` (`ORIGIN.x`), nilai enum (`Mode.Off`, `m.Mode.Off`; RFC-008), konstruksi union yang argumennya konstan (`Cmd.Status`, `Cmd.Set(5)`, `Cmd.Move(Point { x: 1, y: 2 })`, `Cmd.Set(LIMIT)`, `m.Cmd.Set(5)`; RFC-011), struct/array literal,
  dan operator wrap/saturasi/bitwise/perbandingan. Operator checked di sini dievaluasi saat kompilasi;
  kalau gagal, hasilnya compile error (`E0441`).
- Perbandingan float (`==`, `!=`, `<`, `<=`, `>`, `>=`) di nilai `immune` dihitung seperti saat jalan): NaN tidak sama dengan apa pun
  dan setiap perbandingan dengan NaN bernilai false kecuali `!=`; `+0` sama dengan `−0`; ±inf dibandingkan seperti bilangan; operand `f32` dibandingkan
  sebagai `f32`. Operasi float di nilai `immune` mengikuti §6.3, termasuk tanpa penggabungan.
- Bentuk yang belum tersedia (§6.2, §6.3, §6.7, §7; D-105 (1)) juga `E0290` di nilai `immune`, dengan teks yang sama:
  `immune K: f64 = (1.5 +? 2.0)?;`, `immune K: usize = 1 +| 2;`, dan `narrow` dari float (sebelumnya `E0440`).
- Nilai `usize` **MUST** sama di target 32 dan 64 bit (§7). Setiap operasi `usize` di nilai `immune` dihitung untuk kedua lebar; bila
  hasilnya berbeda, atau operasi tercek gagal hanya di salah satu lebar, `E0440` di operasi itu (operand kiri untuk operator biner,
  operator untuk unary), dengan pesan `result of '-%' on usize depends on whether usize has 32 or 64 bits` dan hint
  `an immune value must be the same on every target; use u64 for this value`. Nama operator di pesan adalah operator operasi itu. Contoh:
  `0 -% 1`, `65536 *% 65536`, `65536 << 16`, `~0`, `-%1`, `(4294967295 +? 1)?`, dan `A +% 1` dengan `immune A: usize = 4294967295;`.
  Operasi tercek yang gagal di kedua lebar, misalnya `(0 -? 1)?`, tetap `E0441`.
- Tipe **MUST NOT** `[]T`.
- Di v0.0.2 tipe **MUST NOT** array atau struct yang memuat array (`E0424`); contoh `immune GREETING: [5]u8 = "hello";` berlaku mulai v0.0.3.
- Tipe sebuah `pub immune` **MUST** tipe `pub` (`E0312`).
- Tipe **MUST NOT** `void` atau `never` (`E0426` di awal deklarasi, §3.1).
- Tipe sebuah `immune` diperiksa lebih dulu daripada nilainya, dan satu `immune` melaporkan paling banyak satu error (§16): `E0401`, `E0424`, `E0426`, dan `E0312` mengalahkan `E0410`, `E0440`, dan `E0441`.
- `immune` bertipe struct sah, termasuk struct bersarang; field-nya boleh dibaca di fungsi dan di `immune` lain. `ORIGIN.x = 5` = `E0502` dan `lend mut ORIGIN` = `E0550`.
- `immune` bertipe union sah (`pub immune DEFAULT_CMD: Cmd = Cmd.Status;`); isinya dibaca lewat `match DEFAULT_CMD { ... }`. `DEFAULT_CMD = ...` = `E0502` dan `lend mut DEFAULT_CMD` = `E0550`. Argumen konstruksi yang bukan konstanta = `E0440`.
- Literal `immune` yang punya field privat dari modul lain = `E0432` (§4.2); konstanta seperti itu disediakan modul pemilik.
- **Batas jaminan**:
  - **Dijamin bahasa:** tidak ada kode Gear-X, termasuk blueprint, yang bisa menulis lewat nama `immune` (`E0502`, `E0550`). Aturan ini
    **MUST** tetap berlaku saat blueprint, raw, dan FFI datang (v0.2): blueprint **MUST NOT** mengambil alamat yang bisa ditulis dari `immune`.
  - **Tidak dijamin:** lokasi fisik (`.rodata`, flash, RAM) dan perlindungan dari pointer mentah atau kode C luar. Itu urusan target,
    linker, dan nanti `layout` di blueprint (v0.0.6). Di v0.0.2 `immune` diterjemahkan ke C `static const`; penempatannya ditentukan
    target dan linker (di banyak chip AVR, data `const` disalin ke RAM; dengan optimasi, nilainya bisa dilipat).
- Di v0.1 tidak ada `const` atau `var` di top-level. **Tidak ada state global yang bisa diubah.**

## 4.7 Blok `Inject` (fungsi milik tipe)

```gex
pub type Counter struct {
    value: u32,
}

Inject: Counter {
    pub fn new() -> Counter {
        return Counter { value: 0 };
    }

    pub fn get(self: lend) -> u32 {
        return self.value;
    }

    pub fn bump(self: lend mut) -> void ? ArithE {
        self.value = (self.value +? 1)?;
    }
}

pub fn main() -> void ? ArithE {
    var c = Counter.new();
    mut c.bump()?;
    const v: u32 = c.get();
}
```

- `Inject: Nama { ... }` adalah deklarasi top-level **tanpa** visibilitas (`pub Inject:` = `E0201`, §4). `Nama` **MUST** tipe `struct`, `enum`, atau `union` buatan user di **modul yang sama**; tipe primitif, set error, dan tipe modul lain = `E0313`; nama tak dikenal = `E0307`. `Inject` untuk `union` sah sejak RFC-011 (aturan sementara `E0290` dicabut).
- Paling banyak satu blok `Inject` per tipe (`E0314`). Isi blok **hanya** fungsi (`E0245`), masing-masing privat atau `pub` (§4) dan mengikuti semua aturan §4.1.
- Dua fungsi bernama sama di satu blok = `E0306` (tanpa overloading). Nama fungsi **MUST NOT** sama dengan nama **anggota** tipe itu, field atau varian (`E0315`; untuk varian aturan P7, RFC-008: `Mode.Auto` sudah berarti varian). Di fungsi enum ber-`self: lend mut`, `self = Mode.Manual;` sah dan `match self { ... }` sah; `Mode.Auto.f()` = `E0553` (nilai sementara). Sama untuk union: `self = Cmd.Status;` dan `match self { ... }` sah; `Cmd.Status.f()` dan `Cmd.Set(1).f()` = `E0553`; nama fungsi sama dengan nama varian = `E0315`.
- **Penerima.** Fungsi berpenerima menulis keyword penerima (§2.2) sebagai parameter **pertama** dengan mode saja: `self: lend` atau `self: lend mut`. Tipenya tidak ditulis; tipenya selalu `Nama`. Dengan tipe = `E0241`; tanpa mode = `E0242`; bukan parameter pertama = `E0243`; di fungsi di luar blok `Inject` = `E0244`; keyword penerima dipakai sebagai nama apa pun = `E0240`. Pesan error tentang penerima selalu menyebut kata "receiver" dan keyword-nya.
- Tidak ada alias tipe (`Self`). Field dan fungsi lain hanya diakses lewat `self.`; nama field saja tidak pernah berarti `self.field`.
- `self: lend` = pinjam baca (`self.value = ...` = `E0551`); `self: lend mut` = pinjam tulis. Penerima salinan tidak ada.
- Fungsi tanpa penerima (misalnya `new`) adalah fungsi biasa; `new` bukan nama istimewa dan tidak ada konstruktor otomatis.
- Pemanggilan (§6.10): fungsi `self: lend` hanya `o.f(...)`; fungsi `self: lend mut` hanya `mut o.f(...)`; fungsi tanpa penerima hanya `Tipe.f(...)` (lintas modul `modul.Tipe.f(...)`). Tanpa `mut` untuk `self: lend mut` = `E0570`; `mut` di tempat lain = `E0571`; bentuk salah jenis (`Tipe.f(lend o)`, `o.new()`) = `E0572`; `mut` yang tidak diikuti `place.f(...)` = `E0246`; nama yang tidak ada di blok = `E0317`.
- `o` **MUST** place (§9 aturan 2). Penerima nilai sementara (`make().get()`, `a[i]?.get()`) = `E0553`, juga untuk fungsi baca; membaca field dari nilai sementara (`make().x`) tetap sah.
- Penerima adalah argumen referensi pertama: `o.f(a)` = `f(lend o, a)` dan `mut o.f(a)` = `f(lend mut o, a)`, dengan semua aturan dan kode §9 (`E0550`, `E0553`, `E0554`). Di dalam fungsi, `mut self.g()` dan `g(lend mut self)` hanya bila `self: lend mut`.
- Visibilitas: tipe privat **MUST NOT** punya fungsi `pub` di blok `Inject`-nya, dan fungsi `pub` **MUST NOT** memakai tipe privat di signature, termasuk set error privat di `-> T ? E` (`E0312`, RFC-012). Fungsi privat dari modul lain = `E0305`. Fungsi di blok boleh memakai field privat tipenya (modul yang sama); modul lain tidak bisa menambah fungsi ke tipe itu.
- Dispatch statis: satu panggilan = satu fungsi yang diketahui saat compile; tanpa interface, pewarisan, atau vtable. Biaya `o.f()` sama dengan `f(lend o)`.
- Blok `Inject` berada di luar `Obey` dan tidak bisa diubah blueprint. `Inject` bukan dependency injection.
