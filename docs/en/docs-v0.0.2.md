
# Struct, References (lend), Methods (Inject), and Enum

## 2. Declarations and literals

Every field is private by default; write `pub` on fields that may be accessed from another module. A literal fills every field exactly once.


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

## 3. Copies and assignment roots

`var q = p` makes a copy value. Changing q does not change p. Assigning to a field or to an entire struct requires a var root or a lend mut parameter. There is no implicit copy-on-write or default value.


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

## 4. Copy parameters

Ordinary parameters are copied and cannot be modified through the parameter name. To edit the copy, create a local var explicitly. To modify the caller, use lend mut in the signature and at the call site.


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

## 5. Modifying multiple fields and whole values

References apply only to parameters and only for the duration of the call. The `tune` function forwards write references to each field; `replace` replaces the entire value. These are access rules, not a memory management model.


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

## 6. References to separate fields

The paths `p.x` and `p.y` are separate, so one may be referenced mutably (`lend mut`) while the other is read (`lend`). Referencing all of `p` at the same time as `p.x` is rejected with E0554. Temporaries are rejected with E0553; a `const` root or a copy parameter for `lend mut` is rejected with E0550.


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

## 7. immune configuration table without arrays

Table holds two named configurations, not an array. All initializers are computed at compile time. C stores CONFIG and NEXT_TIMEOUT as static const; the live var is a mutable copy. Changing live does not change CONFIG.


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

## 8. Two-module flat encapsulation

Keep both files directly in src. The caller creates Order through the owner's `pub` functions; the `stock` field remains private (no `pub`). The public id field can be modified and any valid value may be copied even when it has private fields. A literal with private fields from another module is rejected with E0432; private read/write is rejected with E0305.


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

## 9. Returning a struct with built-in errors

The make function returns Triple or ArithE. Each `?` marker in the literal propagates failure explicitly. Trace records the sequence 1, 2, 3; this program takes the success path. There are no user-defined errors or surface.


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

## 10. Failure stops the literal

This case has the same shape as the previous example, but the second step fails. Trace stops at 12: the third field is not evaluated. The error is handled by match, so main still exits 0. This is a failure path that actually executes.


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

## 11. Evaluation order and value snapshots

a reads x when its value is 5, then b changes x to 6. The result must be 5 6 under every profile. The order of initializer writing determines evaluation, not the order of field declarations.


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

## A. Diagnostics checked

| Code | Rule and negative example cases |
|---|---|
| E0305 / E0432 | Private access / cross-module literal: private_read, private_write, private_literal |
| E0312 | Private type in a public item: public_private_parameter, public_private_return, public_private_field, public_private_immune |
| E0420 / E0421 / E0422 | Recursive type, empty, duplicate field: decl_recursive_direct, decl_empty, decl_duplicate |
| E0423 | Built-in field name: field_reserved_u8, field_reserved_ArithE; void/never currently E0201, proposal QA-0.0.2-003 |
| E0424 / E0290 | Array in composite/immune and align deferred: decl_array, immune_array, decl_align; `#[...]` domains are not available yet |
| E0430 / E0410 / E0412 / E0414 | Missing field, literal beyond type, different type, struct comparison: literal_missing, literal_overflow, literal_wrong_type, struct_compare_eq |
| E0440 / E0441 | Non-constant immune / checked operation fails: immune_nonconstant, immune_checked_fail |
| E0501 / E0502 / E0551 | Initialization and assignment roots: literal_no_init, assign_copy_field, assign_lend_field |
| E0550 / E0552 / E0553 / E0554 | Reference root, mode matching, temporary place, and parameter access overlap |

The negative cases have been tried in compilation; they do not produce an executable. `Point {}` is rejected with E0201 because the grammar requires an initializer, but the message "expected ;" is less helpful.


---

## 12. Methods and `Inject` blocks on `struct`

Data remains declared inside `struct`, while related functions and methods are declared separately inside an `Inject: TypeName { ... }` block in the same module. The first receiver parameter is written `self: lend` (read reference) or `self: lend mut` (write reference). At the call site, a method with a `lend mut` receiver must be prefixed with the `mut` keyword (`mut c.bump()`), so the reader sees the possibility of a value change directly without inspecting the declaration.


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

## 13. Replacing the whole `self` value and field place chains (`p.g.f()`)

Inside a `self: lend mut` method, the entire receiver value can be replaced with `self = ...`, and methods can be called directly on nested field places (`mut p.g.add_and_read(5)`).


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

## 14. Cross-module methods and related functions

When a `struct` has private fields (no `pub`), another module cannot construct a literal directly, but can call `pub` related functions (`account.Account.open(100)`) and `pub` methods (`mut acc.deposit(55)`, `acc.current()`).

`src/account.gex` and `src/main.gex`.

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

## 15. `enum`, `==`/`!=` comparison, `match`, and `immune`

An `enum` declares a closed set of named variants without payloads and without underlying numeric values. Variants have the same visibility as their `enum` type, can be used in `immune` constants, compared with `==` and `!=` between the same `enum` type, and matched exhaustively with `match`.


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

## 16. `Inject` blocks on `enum` and cross-module qualification (`module.Enum.Variant`)

An `enum` type also supports `Inject` blocks (as long as the function name does not match a variant name — rule P7, `E0315`). Inside a `self: lend` method, `match self` matches the receiver value directly; inside a `self: lend mut` method, `self = ...` changes the variant at the caller's place.

`src/device.gex` and `src/main.gex`.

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
