# 5. Bindings and Visibility

## 5.1 `const` and `var`

```gex
const x: u32 = 10;
const y = compute(x);      // type from the right-hand side
var acc: i64 = 0;
```

- `const` and `var` only inside a function. `const` at top level = `E0201` with the hint `a top-level constant is written immune NAME: T = value;`
  (also for `pub const`; RFC-013). Differences between `const` and `immune` (§4.6):

  | | `const` | `immune` |
  |---|---|---|
  | Place | inside a function | top-level only |
  | Value computed | when the statement executes; the right-hand side may be any expression | at compile time (`E0440`, `E0441`) |
  | Visibility | local to its block | private or `pub` |
  | Slice `[]T` | allowed | not allowed |
  | Name spelling (convention, not checked by the compiler) | `huruf_kecil` | `HURUF_BESAR` |

- Must be initialized (`E0501`). `var x: u32;` without a value does not exist.
- Type inference is only from the right-hand side. If the right-hand side has no type of its own (a literal without context), an annotation is required (`E0403`).
- The type of a binding **MUST NOT** be `void` or `never`, whether written (`const x: void = nothing();`) or inferred (`const x = nothing();`): `E0426` at the
  `const` or `var` keyword (§3.1). A binding of array type with `void` or `never` elements gets the array-element `E0426` (§8.1), not the binding `E0426`. Such a
  binding reports no other errors, and its use does not cause follow-on errors (§16).
- `const` cannot be reassigned (`E0502`) and cannot be passed as a `lend mut` parameter (`E0550`).
- **No shadowing** (`E0503`): a local name must not be the same as a name visible in any scope that encloses it,
  including parameters, top-level names in the same module, and module names from `use`.
- **Built-in names.** This table is the only list of built-in language names; other parts of the spec and the error list refer to it:

  | Name | Kind |
  |---|---|
  | `uN` (1 ≤ N ≤ 64), `i8`, `i16`, `i32`, `i64`, `usize`, `f32`, `f64`, `bool` | primitive types (§3.1) |
  | `ArithE`, `IndexE` | built-in error sets (§11.2) |
  | `widen`, `narrow`, `wrap`, `bitcast` | conversion functions (§7) |
  | `len` | built-in function (§8) |
  | `trunc` | reserved for float rounding (v0.0.4); not a function in v0.1 |

  Names in the table cannot be redeclared by a program. A declaration with such a name (function, type, `immune`, `surface`, parameter,
  binding, loop variable) = `E0306` at top level and `E0503` inside a function. **Field** names (struct and error payload) that are in the table =
  `E0423` (§4.2). `void` and `never` are also built-in types, but both are keywords (§2.2): in any name position the parser rejects them first
  with `E0201`. Variant names are not subject to this rule, except `ok` and `err` (§10.6). `IoE` is not in the table: it belongs to `std`
  (§11) and is valid as a name.
- **`trunc`.** A call `trunc(x)` and any other reference to the name `trunc` = `E0307`; a declaration named `trunc`, including
  `fn trunc()`, = `E0306` at top level and `E0503` inside a function; a field named `trunc` = `E0423`. All those diagnostics carry the exact hint
  `integer truncation is now wrap(x); trunc is reserved for float rounding (v0.0.4)`.
- A top-level type name **MUST NOT** be the same as the name of a module `use`d in that module (`E0316`): `a.f()` must always be unambiguous, whether it is a function of module `a` or a function belonging to type `a` (§4.7).

## 5.2 Scope

- Each `{ }` creates a new scope. A binding ends at the end of the block where it is declared.
- A name in value position **MUST** refer to a binding, function, or item visible at that place. An unknown name, or one that is not a value (type name, function without `(...)`, error variant outside `return error`), = `E0307`.
