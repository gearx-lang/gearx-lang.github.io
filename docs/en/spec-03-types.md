# 3. Types

## 3.1 Primitives

| Type | Meaning |
|---|---|
| `u8 u16 u32 u64` | Standard unsigned |
| `u1` … `u64` | Unsigned of **arbitrary width** N bits (1 ≤ N ≤ 64). `u8` etc. are special cases. Only the **canonical spelling** forms a type: N in decimal without leading zeros. `u08`, `u0064`, `u0`, `u65`, and `i08` are ordinary names; in a type position = `E0401`, with the corresponding canonical spelling hint when one exists (`write u8` for `u08`, `write u64` for `u0064`, `write i8` for `i08`; `u0` and `u65` have no hint) |
| `i8 i16 i32 i64` | Signed two's complement. Arbitrary width for signed **does not exist** |
| `usize` | Unsigned with the width of the target pointer (32 or 64 bits). A distinct type, not an alias |
| `f32 f64` | IEEE 754 binary32 / binary64 |
| `bool` | `true` / `false`, not a number |
| `void` | No value (function return, union variant without data) |
| `never` | Never produces a value (functions that always `panic` or `loop` without end) |

**Types without a value.** `void` and `never` have no value, so they **MUST NOT** be the type of anything that stores a value (`E0426`):
`const` and `var` bindings (type written or inferred from its value, `const x = nothing();`; §5.1), parameters, including `lend` and `lend mut` (§4.1),
`immune` (§4.6), array elements `[N]T` wherever that type is written (§8.1), slice elements `[]T` (§8.3), struct fields and error payload fields (§4.2, §4.5),
and `never` union variants (§4.4). `void` remains valid as a return type and as a union variant without data; `never` as a return type.
`E0426` is a declaration type error: it is checked together with other types in that declaration, and a declaration that gets it reports no other error
(binding or `immune` value); uses of such a parameter or binding do not cause follow-on errors (§16).
"Checked first" means before the **value**: the value of a binding or `immune` whose declaration gets `E0426` is not checked, nor are unknown names
(`E0307`), except plain operators (`E0102` is still reported, D-085). Other errors on that declaration itself take precedence and the declaration
does not get `E0426`: a name that shadows a module item (`E0503`), a slice in a forbidden place (`E0530`), and a private type in a `pub` signature (`E0312`).
A parameter whose name gets `E0503` gets `E0503` and `E0426` together, like `E0503` and `E0401`.

## 3.2 Composite

| Form | Meaning |
|---|---|
| `[N]T` | Fixed-size array. `N` an integer literal ≥ 1 |
| `[]T` | Slice: **read-only** view into an array. Its use is restricted (§8.3) |
| `struct` | Collection of named fields |
| `enum` | Choice without data |
| `union` | Choice with data (tagged union) |
| `error` | Error set (§11) |

## 3.3 Type Equality

- Two types are the same **only if identical**. `u8` ≠ `u16`, `u32` ≠ `usize`, `u64` ≠ `usize`.
- A named type is the same only as itself, even if its contents are identical.
- The only exception: an expression of type `never` is accepted in a position whose type is already determined from outside that expression, because it never
  produces a value: typed binding value, function argument, `return`, array literal element, field value, right-hand side of an assignment, `if` and
  `while` condition, `for` bound, operand of `not`, left operand of `and` and `or`, index, slice bound, shift count (`<<`, `>>`), if-expression branch, and
  match-expression arm. In positions that use the expression's type to determine another type or meaning, `never` is rejected like any other mismatched type
  (`E0412`): operands of arithmetic, bitwise, comparison, and negation operators, left operand of shift, `match` subject, field access, argument of `len`, and
  argument of conversion functions (`widen`, `narrow`, `wrap`, `bitcast`). The right operand of `and` and `or` is subject to function call rules (`E0520`, §6.5),
  whatever its type.

## 3.4 Memory Layout

The memory layout of structs, unions, and enums in v0.1 is **not guaranteed**. The `layout` feature (blueprint) is deferred.
