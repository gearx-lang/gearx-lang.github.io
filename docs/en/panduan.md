# Gear-X Learning Guide

This guide is organized in sequence for learning Gear-X from your first project through `struct`, parameter references (`lend`), methods (`Inject`), and `enum`.

## Table of Contents

- [1. Introduction](#bab-1)
- [2. First Project](#bab-2)
- [3. Data Types and Variables](#bab-3)
- [4. Functions](#bab-4)
- [5. Arithmetic and Operators](#bab-5)
- [6. Branching and Loops](#bab-6)
- [7. Error Handling](#bab-7)
- [8. Struct](#bab-8)
- [9. Parameter References (`lend`)](#bab-9)
- [10. Modules and `immune` Constants](#bab-10)
- [11. Methods and `Inject` Blocks](#bab-11)
- [12. Enum and `match` Matching](#bab-12)

---

<a id="bab-1"></a>
## 1. Introduction

Gear-X is a low-level systems programming language with a compiler called `rotor`. `.gex` source code is translated into portable source code and then compiled into a native binary program.

Gear-X prioritizes behavior that is written clearly in the source code:
- No silent numeric type conversions.
- The choice of arithmetic behavior (`+%`, `+|`, `+?`) is written directly on the operator.
- Functions that can fail state the error possibility in their return type (`T ? E`).
- Parameter references (`lend` and `lend mut`) are visible both in the function declaration and at the call site.

---

<a id="bab-2"></a>
## 2. First Project

Every Gear-X project has a `rotor.toml` configuration file and a `src/` folder containing `main.gex`.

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

The simplest program in `src/main.gex`:

```gex
use std;

pub fn main() -> void ? std.IoE {
    std.print("hello, gear-x\n")?;
}
```

Run it with `rotor run .` or build the binary with `rotor build .`. See the complete basic examples in [Language Fundamentals](docs-v0.0.1.html).

---

<a id="bab-3"></a>
## 3. Data Types and Variables

### 3.1 Integers, Booleans, and Bit Width
Gear-X provides:
- Unsigned integers with precise bit widths from `u1` to `u64` (for example `u1`, `u8`, `u12`, `u16`, `u32`, `u64`).
- Signed integers `i8`, `i16`, `i32`, and `i64`.
- The `bool` type (`true` and `false`), `void`, and `never`.

### 3.2 `const` and `var`
Use `const` for values that do not change and `var` for variables whose values will be modified.

### 3.3 Explicit Conversions (`widen`, `narrow`, `wrap`, `bitcast`)
Gear-X does not mix integer types of different widths automatically:
- `widen(x)` — widens the type to one that can hold the entire value range without risk of data loss.
- `narrow(x)` — checks at runtime whether the value fits in the target type, and produces `ArithE` if it exceeds the bounds.
- `wrap(x)` — takes the value modulo 2^N when the target type is narrower, matching the behavior of `+%`.
- `bitcast(x)` — preserves the bit pattern while interpreting it as a signed or unsigned type of the same width.

---

<a id="bab-4"></a>
## 4. Functions

Top-level functions are private by default. Add `pub` to make a function usable from another module; write the `fn` keyword, a parameter list, and a return type:

```gex
fn tambah(a: u32, b: u32) -> u32 {
    return a +% b;
}
```

Ordinary parameters are received as copies that cannot be modified directly. When a function needs to modify data owned by the caller, use `lend mut`.

---

<a id="bab-5"></a>
## 5. Arithmetic and Operators

For addition, subtraction, and multiplication, you choose the behavior when *overflow* occurs:
- **Wrapping (`+%`, `-%`, `*%`)** — the value wraps around the bounds of the type's bit width.
- **Saturating (`+|`, `-|`, `*|`)** — the value stops at the minimum or maximum bound of the type.
- **Checked (`+?`, `-?`, `*?`, `/?`, `%?`)** — returns a result of type `T ? ArithE` that can be propagated with `?` or handled with `match`.

---

<a id="bab-6"></a>
## 6. Branching and Loops

- `if` can be used as a statement or as an expression producing a value (`const maks = if a > b { a } else { b };`).
- Loops are available through `while`, an unconditional `loop`, and `for i: u64 in awal..akhir`.
- `break` and `continue` can be combined with labels (`outer: while ...`) to exit nested loops.

---

<a id="bab-7"></a>
## 7. Error Handling

Functions that can fail list the value type and error set with a `?` sign, for example `-> u32 ? ArithE`.
- Use the `?` operator at the end of an expression to propagate the error to the caller.
- Use `match` with the arms `ok(value) => ...` and `err(e) => ...` to handle the result directly.

---

<a id="bab-8"></a>
## 8. Struct

A `struct` groups several named fields. Fields are private by default; write `pub` on fields that may be accessed from another module. Creating a `struct` value requires filling every field explicitly:

```gex
pub type Point struct {
    pub x: u64,
    pub y: u64,
}
```

See the complete example in [Struct, References (lend), Methods (Inject), and Enum](docs-v0.0.2.html).

---

<a id="bab-9"></a>
## 9. Parameter References (`lend`)

- `lend T` grants read access to the caller's value without copying the entire data contents.
- `lend mut T` grants modify access to the caller's variable.
- Both the parameter declaration and the call site must write `lend` or `lend mut` so the flow of data changes is clearly visible.
- References last only for the call; `lend` cannot be stored in fields, local bindings, or return types.

---

<a id="bab-10"></a>
## 10. Modules and `immune` Constants

- Other `.gex` files inside `src/` can be used with `use module_name;`.
- `immune` declares a module-level constant that is evaluated at compile time and cannot be changed at runtime:

```gex
pub immune BATAS_MAKS: u64 = 1024;
```

---

<a id="bab-11"></a>
## 11. Methods and `Inject` Blocks

Data (`struct`, `enum`, `union`) is declared separately from its functions. Methods and related functions are written inside an `Inject: TypeName { ... }` block:
- Read methods use the receiver `self: lend` and are called as `obj.method_name()`.
- Methods that modify the value use the receiver `self: lend mut` and must be called with the `mut` prefix: `mut obj.method_name()`.
- Related functions without `self` are called through the type name: `TypeName.function_name()`.

---

<a id="bab-12"></a>
## 12. Enum and `match` Matching

An `enum` defines a closed list of symbolic variants with no hidden numbers behind them:

```gex
pub type Mode enum { Auto, Manual, Off }
```

`enum` values are compared with `==` or `!=` and matched exhaustively using `match`. A complete example is available in [Struct, Inject Methods, and Enum](docs-v0.0.2.html).
