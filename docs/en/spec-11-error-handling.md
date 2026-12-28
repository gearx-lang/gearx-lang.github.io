# 11. Error Handling

**Built-in error set principle.** A built-in error set exists only for errors produced by language operations (checked operators, indexing; later
float conversion). Errors from a library stay in the library's module and are always written with the module prefix (`std.IoE`). A new built-in set
**MUST** follow this principle and be named in the RFC of the feature that introduces it.

## 11.1 Error sets

```gex
pub type OrderE error {
    NotFound { id: u32 },
    TooLarge { need: u64, max: u64 },
    BadTotal,
}
```

- Closed set. A variant without data is written with just its name. A variant with data carries **named fields** (`NotFound { id: u32 }`), at least one field. This style is intentionally different from unions (one unnamed payload): an error carries several pieces of information for the caller.
- The declaration is checked **at declaration time**, also when the set is unused and also in a module that is not `use`d:
  - a set with no variants = `E0421`;
  - a duplicate variant name = `E0422` (message "variant", first location); a duplicate field name within one variant = `E0422` (message "field");
  - a field name that is in the built-in name table §5.1 = `E0423` (field naming rule §4.2);
  - a variant name `ok` or `err` = `E0423` with the hint `ok/err are reserved for result patterns; choose another variant name`;
  - field type: primitive, struct, enum, union. An array, or a struct/union containing an array = `E0424` (v0.0.3); a slice = `E0530`; `void` or `never` = `E0426`; an error set type = `E0427` (§11.4).
- An error set cannot be a struct field, union payload, or error payload (`E0427`), so there is no recursion through an error set and `E0420` does not apply to it. Example: `pub type E error { A { s: S } }` with `pub type S struct { pub e: E }` = exactly one `E0427` at field `e`.
- Variants and payload fields **do not** have their own visibility; their contents follow the visibility of the set, so all fields can be read wherever the set is visible. `pub` in front of a variant or payload field = `E0201` with the hint `the data of a variant follows the visibility of its type`.
- A `pub` set whose payload field has a private type = `E0312` (rule A3).
- Another module **may** construct a variant of a `pub` set: `return error m.E.V { ... }`. This is intentional, for wrapper functions.
- The `E` suffix (`OrderE`) is a convention; the compiler does not enforce it.

## 11.2 Built-in error sets

| Set | Variant | Source |
|---|---|---|
| `ArithE` | `Overflow`, `DivZero`, `NotFinite` | Checked operators, `narrow` |
| `IndexE` | `OutOfBounds` | Checked indexing and slicing |

`std.IoE` and `testing.TestE` are defined by the standard library (§12).

## 11.3 Fallible functions

```gex
fn find(list: []Order, id: u32) -> Order ? OrderE {
    for o in list {
        if o.id == id {
            return o;
        }
    }
    return error OrderE.NotFound { id: id };
}
```

- `return v;` → success. `return;` for `-> void ? E`.
- `return error E.V;` or `return error E.V { f: x };` → failure. `E` **MUST** be the same as the set in the signature (`E0620`).
- `return error e;` with `e` of type `E` (for example the result `err(e)` in a `match`) is also legal.
- In `return error E.V;`, `E` is the path of the error set as visible in that file: `ArithE.Overflow`, or
  `std.IoE.WriteFailed` with `use std;`. `IoE.WriteFailed` without `std.` names nothing (`E0401`). A single name alone
  (`return error e;`) **MUST** be a binding whose type is that set: a name that does not name a binding = `E0307`; a binding of another type = `E0620`, with a message
  that names the binding's type and the set in the signature. A known name that is not a binding (for example `immune`, a type, a function, or the name of the set itself)
  says `"K" is not a binding; return error takes a variant of OrderE or a binding of type OrderE`, not `unknown name`; an unknown name remains
  `unknown name "K"`. The hint `a variant is written with its set: 'return error OrderE.K;'` appears only when `K` is a variant of the set in the signature; otherwise the hint lists
  the variants of that set in declaration order, at most five then `, ...`: `variants of OrderE: NotFound, BadTotal`.
- A variant that does not exist in the set (`return error E.Nope;`, also `return error m.E.Nope;`) = `E0425` with the same text as enums and
  unions: `error set E has no variant "Nope"`.
- Payload fields are written like a struct literal: each field exactly once, order is free, evaluated in written order (§6.11). Missing, extra, duplicate, or unknown = `E0430`: missing field `missing field "id" in error variant NotFound`; extra or unknown field `error variant NotFound has no field "x"` with a hint listing the fields of that variant; duplicate field uses the struct literal duplicate-field message.
- A variant without data is written without braces: `return error E.A;`. `E.A { }` = `E0430` ("variant A carries no data; write E.A").

## 11.4 Handling a `T ? E` result

An expression of type `T ? E` **MUST** be immediately followed by one of these (`E0602`):

| Form | Condition | Meaning |
|---|---|---|
| `expr?` | The error set of `expr` is **identical** to the set in the function signature (`E0603`) | On failure, propagate the error |
| `expr?(S)` | `S` is a surface from the set of `expr` to the function's set (`E0604`) | On failure, map through `S`, then propagate |
| `match expr { ok(v) => ..., err(e) => ... }` | both `ok` and `err` are required | Handled manually |

- A `T ? E` result **MUST NOT** be stored in a binding (`const r = f();` = `E0602`).
- `?` in a function that does not return an error = `E0605`.
- `ok(_)` and `err(_)` discard their value explicitly.

**Error values.** A value of an error set type exists only in three places: an `err(e)` binding, a field binding in a `match` arm whose subject is an error value (§10.6), and a function parameter. Such a value may be the subject of a `match`, a function argument, and `return error e;`.

- An error set type in any other place = `E0427` ("an error value can only be bound by err(e), by a match arm, or passed as a parameter in v0.1"). Those places:
  - a struct field, union payload, error payload;
  - a return type `-> OrderE` (not `-> T ? OrderE`);
  - a `const`/`var` of an error type, including the copy `const x = e;`;
  - `immune`, an array element, a slice `[]E`.
- `E0427` is checked **at declaration time** for fields, payloads, return types, and `immune`, also when that declaration is unused and also in a module that is not `use`d. For local `const`/`var`, when the function is checked.
- **Priority:** if one declaration (function, struct, union, error set, surface, `immune`) violates both `E0427` and `E0312`, only `E0427` is reported for that declaration. Example: `pub fn f(e: E) -> E` with `E` private = exactly one `E0427`, at the return type.
- `OrderE.BadTotal` as a value outside `return error` = `E0307`. `==` on error values = `E0414`. `e.id` = `E0412` with the hint `the payload of an error is read with match`.
- `?` is only for exactly the same (nominal) set: two sets with the same variants are still two different sets; between sets, `?(S)` is required.

## 11.5 `surface`

**`#[...]` is a domain marker, not an attribute.** It is always followed by a `{ ... }` block belonging to that domain, does not attach to other items, has no
arguments, and generates no code. In v0.1 **no domain is available**: every `#[blueprint] { ... }` block,
including empty blocks and blocks containing `surface`, = `E0290` (`domain #[blueprint] is not available yet`; D-103) with the hint
`surface is a top-level item: write surface S: A -> B { ... } without #[blueprint]`. `#[cpu]` and `#[os]` = `E0290` without a hint. Other
domain names, including `gpu`, = `E0201`; a full reserved word after `#[` (`#[sail]`) remains `E0290`, because §2.3 applies "at any position". A marker that is not followed by a block (`#[blueprint]` then `pub fn ...`) or that has arguments
(`#[blueprint(x)] { }`) is the syntax error `E0201` for any domain name, before the `E0290` rule above. There is no `#![...]`, `#[derive]`, or `#[test]`; `#!` is a single `E0101` (`#` not immediately followed by `[`), with no follow-on diagnostic for `!`. `#` must be immediately adjacent to `[` (§2.4).
**Blueprint is a memory domain only; `surface` is not part of blueprint**. The full blueprint waits for the blueprint RFC (v0.0.6).

`surface` is an ordinary top-level item for mapping errors between sets, with §4 visibility:

```gex
pub surface ArithToOrder: ArithE -> OrderE {
    Overflow  => OrderE.BadTotal,
    DivZero   => OrderE.BadTotal,
    NotFinite => OrderE.BadTotal,
}
```

- **Exhaustive**: every variant of the source set **MUST** appear exactly once: a variant that does not appear = `E0630`, a variant that appears twice = `E0611`
  (same as `match`, §10.6; D-099). A wildcard is forbidden (`E0631`).
- A name on the left of `=>` is a variant of the source set; a variant that does not exist = `E0425`.
- **The target path** **MUST** be exactly the way the target set is written in that surface's signature, plus `.Variant`:
  `SrcE -> AppE` uses `AppE.Missing`, `SrcE -> m.AppE` uses `m.AppE.Missing`. A prefix that differs from how it is written in the signature (another set,
  a longer or shorter path, a module prefix that does not exist or does not match the signature) = `E0620` with a hint that
  names the correct form (`write AppE.Missing`), meaning the same as `return error E.V` whose set is not the signature's set (§11.3).
  A correct prefix but a variant that does not exist = `E0425`.
- The target **MUST** be a variant of the target set **without payload** (`E0632`). The source variant's payload is discarded; this is intentional and stated here.
- A surface is private or `pub` (§4) and is referenced like other items: `x?(order.ArithToOrder)` from another module, only for a `pub` surface.
- A `pub` surface whose source or target set is private = `E0312` (rule A3, RFC-012). A private surface may use a private set in its module.
- One module may have many surfaces. A duplicate name = `E0310`.

## 11.6 `main`

| Signature | Behavior |
|---|---|
| `pub fn main() -> void` | Exits with code 0 |
| `pub fn main() -> void ? E` | Failure: prints `error: main.OrderE.NotFound` to stderr, exits with code 1 |
| `pub fn main() -> never` | Never finishes normally |

A user-made set is printed with its module name, **also for the `main` module**: `error: main.OrderE.NotFound`, `error: m.E.Bad`. A built-in set without a module remains without a prefix (`error: ArithE.Overflow`); `std.IoE` is printed as before. The payload is not printed. The error set in `pub fn main() -> void ? E` **MUST** be `pub` (`E0312`, rule A3 without an exception for `main`).

`main` takes no arguments in v0.1. The entry module is determined by `rotor.toml` (`build.entry`).

- The entry module (`build.entry`, §12.3) **MUST** have a `pub fn main()` with no parameters, in one of the three forms
  above. Anything else = `E0705`: no `main`, `fn main` without `pub` (hint `write pub fn main`), a `main` with parameters, or another
  return type, including `-> never ? E`.

## 11.7 Hosted entry point

A hosted program starts from a C `main` generated by the compiler (*shim*). The shim does this, and only this:

1. `gx_rt_init()`.
2. Calls the Gear-X `main`.
3. Ends the process with `_Exit(0)` if `main` finishes successfully, or with `_Exit(1)` after printing
   `error: <set>.<varian>` to stderr if `main` returns an error (§11.6). The shim does not return from the C `main`
   (returning from the C `main` is equivalent to `exit()`, which runs the C library shutdown steps).

`panic` anywhere ends the process immediately with code 101 (§10.7). `main -> never` never reaches step 3.

The contents of `gx_rt_init` per platform:

| Platform | Step | Reason |
|---|---|---|
| Linux (certified) | `signal(SIGPIPE, SIG_IGN)` | Writing to an already-closed pipe becomes `std.IoE.WriteFailed` through the ordinary error path, not a process killed by a signal |
| Windows (not yet certified, D-025) | `_setmode(1, _O_BINARY)`, `_setmode(2, _O_BINARY)` | stdout and stderr are written as raw bytes, without translation of `\n` to `\r\n` |

There are no other steps. The shim and runtime **MUST NOT**:

- register `atexit` or `at_quick_exit` functions;
- allocate heap;
- read the environment, program arguments (the C `main` is `int main(void)`), or stdin;
- write through stdio streams (`printf`, `FILE`). All output goes through `write` directly, so there are no buffers that need to be
  flushed;
- call `setlocale`. The locale stays `"C"`, so number formatting does not depend on the environment;
- change signal dispositions other than those in the table.

Initialization of the C library before the C `main` (*crt0*) is outside the compiler's control. A bare-metal entry (reset vector, OS-less startup) is not the shim's concern; it is written by the user in a blueprint, outside v0.1.
