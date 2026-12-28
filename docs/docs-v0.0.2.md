
# Struct, Referensi (lend), Method (Inject), dan Enum

## 2. Deklarasi dan literal

Setiap field bersifat privat secara default; tulis `pub` pada field yang boleh diakses dari modul lain. Literal mengisi seluruh field tepat sekali. 


```gex
use std;
pub type User struct {
    pub id: u32,
    name_len: u8,
}
pub fn main() -> void ? std.IoE {
const u = User { id: 7, name_len: 3 };
std.print_uint(widen(u.id))?; std.print("\n")?;
}
```

Output:

```text
7
```

## 3. Salinan dan akar assignment

`var q = p` membuat nilai salinan. Mengubah q tidak mengubah p. Assignment field maupun seluruh struct memerlukan akar var atau parameter lend mut. Tidak ada salin-ubah atau default.


```gex
use std;
pub type Point struct { pub x: u64, pub y: u64 }
pub fn main() -> void ? std.IoE {
var p = Point { x: 1, y: 2 };
var q = p; q.x = 5;
p = Point { x: 8, y: 9 };
std.print_uint(p.x)?; std.print(" ")?;
std.print_uint(q.x)?; std.print(" ")?;
std.print_uint(q.y)?; std.print("\n")?;
}
```

Output:

```text
8 5 2
```

## 4. Parameter salinan

Parameter biasa disalin dan tidak dapat diubah lewat nama parameter. Jika ingin mengedit salinan, buat var lokal secara eksplisit. Jika ingin mengubah pemanggil, gunakan lend mut pada signature dan call site. 


```gex
use std;
pub type Point struct { pub x: u64, pub y: u64 }
fn change(p: Point) -> Point { var local = p; local.x = 9; return local; }
pub fn main() -> void ? std.IoE {
const p = Point { x: 5, y: 6 };
const q = change(p);
std.print_uint(p.x)?; std.print(" ")?;
std.print_uint(q.x)?; std.print("\n")?;
}
```

Output:

```text
5 9
```

## 5. Mengubah beberapa field dan seluruh nilai

Referensi hanya berlaku untuk parameter dan hanya selama pemanggilan. Fungsi `tune` meneruskan referensi tulis ke tiap field; `replace` mengganti seluruh nilai. Ini aturan akses, bukan model pengelolaan memori.


```gex
use std;
pub type Point struct { pub x: u64, pub y: u64 }
fn bump(x: lend mut u64) -> void { x = x +% 1; }
fn tune(p: lend mut Point) -> void { bump(lend mut p.x); bump(lend mut p.y); }
fn replace(p: lend mut Point) -> void { p = Point { x: p.x +% 1, y: p.y +% 1 }; }
pub fn main() -> void ? std.IoE {
var p = Point { x: 3, y: 8 };
tune(lend mut p);
replace(lend mut p);
std.print_uint(p.x)?; std.print(" ")?;
std.print_uint(p.y)?; std.print("\n")?;
}
```

Output:

```text
5 10
```

## 6. Referensi field yang terpisah

Jalur `p.x` dan `p.y` terpisah sehingga satu boleh direferensikan untuk ditulis (`lend mut`) sambil lainnya dibaca (`lend`). Mereferensikan seluruh `p` bersamaan dengan `p.x` ditolak E0554. Tempat sementara ditolak E0553; akar `const` atau parameter salinan untuk `lend mut` ditolak E0550.


```gex
use std;
pub type Point struct { pub x: u64, pub y: u64 }
fn f(x: lend mut u64, y: lend u64) -> void { x = x +% y; }
pub fn main() -> void ? std.IoE {
var p = Point { x: 1, y: 2 };
f(lend mut p.x, lend p.y);
std.print_uint(p.x)?; std.print(" ")?;
std.print_uint(p.y)?; std.print("\n")?;
}
```

Output:

```text
3 2
```

## 7. Tabel konfigurasi immune tanpa array

Table memuat dua konfigurasi bernama, bukan array. Semua initializer dihitung saat kompilasi. C menyimpan CONFIG dan NEXT_TIMEOUT sebagai static const; var live adalah salinan yang boleh diubah. Perubahan live tidak mengubah CONFIG.


```gex
use std;
pub type Limits struct { pub retries: u8, pub timeout: u64 }
pub type Config struct { pub port: u16, pub limits: Limits }
pub type Table struct { pub development: Config, pub production: Config }
pub immune CONFIG: Table = Table {
    development: Config { port: 8080, limits: Limits { retries: 2, timeout: 10 } },
    production: Config { port: 443, limits: Limits { retries: 4, timeout: 30 } },
};
pub immune NEXT_TIMEOUT: u64 = CONFIG.production.limits.timeout +% 1;
fn tune(c: lend mut Config) -> void {
    c.limits.retries = c.limits.retries +| 1;
    c.limits.timeout = NEXT_TIMEOUT;
}
pub fn main() -> void ? std.IoE {
    var live = CONFIG.production;
    tune(lend mut live);
    std.print_uint(widen(live.port))?; std.print(" ")?;
    std.print_uint(widen(live.limits.retries))?; std.print(" ")?;
    std.print_uint(live.limits.timeout)?; std.print(" ")?;
    std.print_uint(CONFIG.production.limits.timeout)?; std.print("\n")?;
}
```

Output:

```text
443 5 31 30
```

## 8. Enkapsulasi dua modul datar

Simpan kedua file langsung di src. Pemanggil membuat Order melalui fungsi `pub` pemilik; field `stock` tetap privat (tanpa `pub`). Field id publik dapat diubah dan seluruh nilai sah boleh disalin walaupun memiliki field privat. Literal berfield privat dari modul lain ditolak E0432; baca/tulis privat ditolak E0305.


```gex
pub type Order struct { pub id: u64, stock: u64 }
pub fn new_order(id: u64) -> Order { return Order { id: id, stock: 7 }; }
pub fn stock(o: lend Order) -> u64 { return o.stock; }
pub fn refill(o: lend mut Order) -> void { o.stock = o.stock +% 1; o.id = o.id +% 1; }
pub immune DEFAULT: Order = Order { id: 10, stock: 11 };
```


```gex
use std;
use order;
pub fn main() -> void ? std.IoE {
    var o = order.new_order(5);
    o.id = 20;
    order.refill(lend mut o);
    std.print_uint(o.id)?; std.print(" ")?;
    std.print_uint(order.stock(lend o))?; std.print(" ")?;
    o = order.DEFAULT;
    const q = o;
    o = order.new_order(40);
    std.print_uint(q.id)?; std.print(" ")?;
    std.print_uint(o.id)?; std.print("\n")?;
}
```

Output:

```text
21 8 10 40
```

## 9. Mengembalikan struct dengan error bawaan

Fungsi make mengembalikan Triple atau ArithE. Tiap tanda ? di literal meneruskan kegagalan secara eksplisit. Trace mencatat urutan 1, 2, 3; program ini memilih jalur sukses. Tidak ada error buatan user atau surface.


```gex
use std;
pub type Triple struct { pub a: u64, pub b: u64, pub c: u64 }
fn step(trace: lend mut u64, id: u64, fail_at: u64) -> u64 ? ArithE {
    trace = (trace *% 10) +% id;
    if id == fail_at { return error ArithE.Overflow; }
    return id;
}
fn make(trace: lend mut u64, fail_at: u64) -> Triple ? ArithE {
    return Triple { a: step(lend mut trace, 1, fail_at)?, b: step(lend mut trace, 2, fail_at)?, c: step(lend mut trace, 3, fail_at)? };
}
pub fn main() -> void ? std.IoE {
var trace: u64 = 0;
match make(lend mut trace, 0) {
 ok(t) => { std.print_uint(t.a)?; std.print(" ")?;
std.print_uint(t.b)?; std.print(" ")?;
std.print_uint(t.c)?; std.print("\n")?; },
 err(_) => { std.print("caught\n")?; },
}
std.print_uint(trace)?; std.print("\n")?;
}
```

Output:

```text
1 2 3
123
```

## 10. Kegagalan menghentikan literal

Kasus ini sama bentuknya dengan contoh sebelumnya, tetapi step kedua gagal. Trace berhenti di 12: field ketiga tidak dievaluasi. Error ditangani match, sehingga main tetap keluar 0. Ini merupakan jalur kegagalan yang benar-benar dijalankan.


```gex
use std;
pub type Triple struct { pub a: u64, pub b: u64, pub c: u64 }
fn step(trace: lend mut u64, id: u64, fail_at: u64) -> u64 ? ArithE {
    trace = (trace *% 10) +% id;
    if id == fail_at { return error ArithE.Overflow; }
    return id;
}
fn make(trace: lend mut u64, fail_at: u64) -> Triple ? ArithE {
    return Triple { a: step(lend mut trace, 1, fail_at)?, b: step(lend mut trace, 2, fail_at)?, c: step(lend mut trace, 3, fail_at)? };
}
pub fn main() -> void ? std.IoE {
var trace: u64 = 0;
match make(lend mut trace, 2) {
 ok(t) => { std.print_uint(t.a)?; std.print(" ")?;
std.print_uint(t.b)?; std.print(" ")?;
std.print_uint(t.c)?; std.print("\n")?; },
 err(_) => { std.print("caught\n")?; },
}
std.print_uint(trace)?; std.print("\n")?;
}
```

Output:

```text
caught
12
```

## 11. Urutan evaluasi dan snapshot nilai

a membaca x saat nilainya 5, lalu b mengubah x menjadi 6. Hasil harus 5 6 di semua profil. Urutan penulisan initializer menentukan evaluasi, bukan urutan deklarasi field.


```gex
use std;
pub type Pair struct { pub a: u64, pub b: u64 }
fn bump(x: lend mut u64) -> u64 { x = x +% 1; return x; }
pub fn main() -> void ? std.IoE {
var x: u64 = 5;
const p = Pair { a: x, b: bump(lend mut x) };
std.print_uint(p.a)?; std.print(" ")?;
std.print_uint(p.b)?; std.print("\n")?;
}
```

Output:

```text
5 6
```

## A. Diagnostik yang diperiksa

| Kode | Aturan dan contoh kasus negatif |
|---|---|
| E0305 / E0432 | Akses privat / literal lintas modul: private_read, private_write, private_literal |
| E0312 | Tipe privat dalam item publik: public_private_parameter, public_private_return, public_private_field, public_private_immune |
| E0420 / E0421 / E0422 | Tipe rekursif, kosong, field ganda: decl_recursive_direct, decl_empty, decl_duplicate |
| E0423 | Nama field bawaan: field_reserved_u8, field_reserved_ArithE; void/never saat ini E0201, usulan QA-0.0.2-003 |
| E0424 / E0290 | Array dalam komposit/immune dan align ditunda: decl_array, immune_array, decl_align; domain `#[...]` belum tersedia |
| E0430 / E0410 / E0412 / E0414 | Field kurang, literal melampaui tipe, tipe berbeda, perbandingan struct: literal_missing, literal_overflow, literal_wrong_type, struct_compare_eq |
| E0440 / E0441 | Immune tidak konstan / operasi checked gagal: immune_nonconstant, immune_checked_fail |
| E0501 / E0502 / E0551 | Inisialisasi dan akar assignment: literal_no_init, assign_copy_field, assign_lend_field |
| E0550 / E0552 / E0553 / E0554 | Akar referensi, kecocokan mode, tempat sementara, dan tumpang tindih akses parameter |

Kasus negatif telah dicoba dikompilasi; tidak menghasilkan executable. `Point {}` ditolak E0201 karena grammar membutuhkan initializer, tetapi pesan “expected ;” kurang membantu.


---

## 12. Method dan blok `Inject` pada `struct`

Data tetap dideklarasikan di dalam `struct`, sedangkan fungsi terkait dan method dideklarasikan secara terpisah di dalam blok `Inject: NamaTipe { ... }` pada modul yang sama. Parameter penerima pertama ditulis `self: lend` (referensi baca) atau `self: lend mut` (referensi tulis). Di tempat pemanggilan, method dengan penerima `lend mut` wajib diawali keyword `mut` (`mut c.bump()`), sehingga pembaca langsung melihat kemungkinan perubahan nilai tanpa memeriksa deklarasi.


```gex
use std;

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

fn free_get(c: lend Counter) -> u32 {
    return c.value;
}

fn free_bump(c: lend mut Counter) -> void ? ArithE {
    c.value = (c.value +? 1)?;
}

pub fn main() -> void ? std.IoE {
    var c = Counter.new();
    const r1: u32 = match mut c.bump() { ok(_) => c.get(), err(_) => 0 };
    const r2: u32 = match free_bump(lend mut c) { ok(_) => free_get(lend c), err(_) => 0 };
    std.print_uint(widen(r1))?;
    std.print(" ")?;
    std.print_uint(widen(r2))?;
    std.print("\n")?;
}
```

Output:

```text
1 2
```

## 13. Penggantian seluruh nilai `self` dan rantai tempat field (`p.g.f()`)

Di dalam method ber-`self: lend mut`, seluruh nilai penerima dapat diganti dengan `self = ...`, dan method dapat dipanggil langsung pada tempat field bersarang (`mut p.g.add_and_read(5)`).


```gex
use std;

pub type Gauge struct {
    level: u64,
}

Inject: Gauge {
    pub fn new(v: u64) -> Gauge {
        return Gauge { level: v };
    }

    pub fn read(self: lend) -> u64 {
        return self.level;
    }

    pub fn reset(self: lend mut, v: u64) -> void {
        self = Gauge { level: v };
    }

    pub fn add_and_read(self: lend mut, delta: u64) -> u64 {
        self.level = self.level +% delta;
        return self.read();
    }
}

pub type Panel struct {
    pub g: Gauge,
}

pub fn main() -> void ? std.IoE {
    var p = Panel { g: Gauge.new(10) };
    const a = mut p.g.add_and_read(5);
    mut p.g.reset(42);
    const b = p.g.read();
    std.print_uint(a)?;
    std.print(" ")?;
    std.print_uint(b)?;
    std.print("\n")?;
}
```

Output:

```text
15 42
```

## 14. Method dan fungsi terkait lintas modul

Ketika `struct` memiliki field privat (tanpa `pub`), modul lain tidak dapat membuat literal secara langsung, tetapi dapat memanggil fungsi terkait `pub` (`account.Account.open(100)`) dan method `pub` (`mut acc.deposit(55)`, `acc.current()`).

`src/account.gex` dan `src/main.gex`.

```gex
pub type Account struct {
    balance: u64,
}

Inject: Account {
    pub fn open(initial: u64) -> Account {
        return Account { balance: initial };
    }

    pub fn current(self: lend) -> u64 {
        return self.balance;
    }

    pub fn deposit(self: lend mut, amount: u64) -> u64 ? ArithE {
        self.balance = (self.balance +? amount)?;
        return self.balance;
    }
}
```

```gex
use std;
use account;

pub fn main() -> void ? std.IoE {
    var acc = account.Account.open(100);
    const after: u64 = match mut acc.deposit(55) {
        ok(v) => v,
        err(_) => 0,
    };
    std.print_uint(acc.current())?;
    std.print(" ")?;
    std.print_uint(after)?;
    std.print("\n")?;
}
```

Output:

```text
155 155
```

## 15. `enum`, perbandingan `==`/`!=`, `match`, dan `immune`

`enum` menyatakan himpunan tertutup varian bernama tanpa payload dan tanpa nilai dasar numerik. Varian memiliki visibilitas yang sama dengan tipe `enum`-nya, dapat dipakai dalam konstanta `immune`, dibandingkan dengan `==` dan `!=` sesama tipe `enum`, serta dicocokkan secara lengkap dengan `match`.


```gex
use std;

pub type Mode enum { Auto, Manual, Off }

pub immune DEFAULT_MODE: Mode = Mode.Auto;
pub immune IS_DEFAULT_AUTO: bool = DEFAULT_MODE == Mode.Auto;

pub fn label(m: Mode) -> u32 {
    return match m {
        Auto => 1,
        Manual => 2,
        Off => 3,
    };
}

pub fn main() -> void ? std.IoE {
    const m = DEFAULT_MODE;
    std.print_uint(widen(label(m)))?;
    std.print(" ")?;
    std.print_uint(widen(label(Mode.Off)))?;
    std.print(" ")?;
    std.print_bool(IS_DEFAULT_AUTO and (m != Mode.Manual))?;
    std.print("\n")?;
}
```

Output:

```text
1 3 true
```

## 16. Blok `Inject` pada `enum` dan kualifikasi lintas modul (`modul.Enum.Varian`)

Tipe `enum` juga mendukung blok `Inject` (selama nama fungsi tidak sama dengan nama varian — aturan P7, `E0315`). Di dalam method `self: lend`, `match self` mencocokkan nilai penerima secara langsung; di dalam method `self: lend mut`, `self = ...` mengubah varian di tempat pemanggil.

`src/device.gex` dan `src/main.gex`.

```gex
pub type State enum { Idle, Busy, Fault }

Inject: State {
    pub fn initial() -> State {
        return State.Idle;
    }

    pub fn code(self: lend) -> u32 {
        return match self {
            Idle => 10,
            Busy => 20,
            Fault => 99,
        };
    }

    pub fn step(self: lend mut) -> void {
        self = match self {
            Idle => State.Busy,
            Busy => State.Idle,
            Fault => State.Fault,
        };
    }
}
```

```gex
use std;
use device;

pub immune BOOT_STATE: device.State = device.State.Idle;

pub fn main() -> void ? std.IoE {
    var s = device.State.initial();
    const c0 = BOOT_STATE.code();
    mut s.step();
    const c1 = s.code();
    const is_busy: bool = s == device.State.Busy;
    const arm_val: u32 = match s {
        Idle => 1,
        Busy => 2,
        Fault => 3,
    };
    std.print_uint(widen(c0))?;
    std.print(" ")?;
    std.print_uint(widen(c1))?;
    std.print(" ")?;
    std.print_bool(is_busy)?;
    std.print(" ")?;
    std.print_uint(widen(arm_val))?;
    std.print("\n")?;
}
```

Output:

```text
10 20 true 2
```

