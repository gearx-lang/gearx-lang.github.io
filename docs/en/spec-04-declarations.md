# 4. Declarations

**Visibility.** Top-level items (`fn`, `type`, `immune`, `surface`) without `pub` are **private**: they can only be used in their module;
from another module = `E0305`. `pub` makes them usable from other modules. The same rule applies to functions in an `Inject` block (§4.7) and struct
fields (§4.2).

- `use`, `test`, `Inject:`, and domain markers `#[...]` have no visibility: `pub` in front of them = `E0201` with hint
  `use, test, Inject, and #[...] have no visibility; remove pub`.
- Variants and their contents (union payload, error set payload field) have no visibility of their own; they follow the visibility of their type.
  `pub` in front of a variant or payload field = `E0201` with hint `the data of a variant follows the visibility of its type`.
- `pb` and `pv` at the start of an item or field = `E0201` with hint `items are private by default; write pub for a public item` (§2.2).

The private default is an **exception** to the "no default" principle (struct literal without default values §6.10, `var` must
be initialized `E0501`, `rotor.toml` without default values `E0701`). It is valid because its default is the most restrictive and its mistakes are always
caught at compile time (`E0305`). It is not a precedent for other defaults.

## 4.1 Functions

```gex
pub fn name(a: T, b: lend U, c: lend mut V) -> R { ... }
pub fn name(...) -> R ? E { ... }
```

- The return type **MUST** be written, including `-> void`.
- Functions `-> void` and `-> void ? E` may end without `return;`. Reaching the end of the body is the same as `return;`:
  success, with no value.
- Value-returning functions (`-> T`, `-> T ? E`) **MUST** `return` on every path. A path that can reach the end of the body = `E0510`.
- Functions `-> never` **MUST NOT** be able to reach the end of the body or `return` (`E0511`).
- These rules also apply to `main` (§11.6): `main -> void` and `main -> void ? E` may end without `return;`.
- There is no overloading, default parameters, or variadics.
- Parameter types **MUST NOT** be `void` or `never`, also through an array or slice element (`E0426`, §3.1; position: parameter name, or `[` of an array or slice).
  One signature reports at most one type error, in this order: other type errors (`E0401`) first, then `E0426` in the return type,
  then parameters from the left.
- Top-level functions are called `name(...)` or `module.name(...)`. Type-owned functions are written in an `Inject` block and called `o.f(...)`, `mut o.f(...)`, or `Type.f(...)` (§4.7, §6.10).

## 4.2 Struct

```gex
pub type User struct {
    pub id: u32,
    name_len: u8,
}
```

- Fields without `pub` are private: they can only be read or written from the same module; from another module = `E0305`.
- A struct **MUST** have at least one field (`E0421`); `struct { }` is rejected.
- Field names **MUST** be unique within one struct (`E0422`; the message names the location of the first field).
- Field names **MUST NOT** equal a name in the built-in name table §5.1 (`E0423`; for `trunc` with the hint in §5.1). `IoE` is not in that table (it belongs to `std`, §11) and is valid as a field name. **Variant** names (enum, union, error) are not subject to this rule, except `ok` and `err` (§10.6); **error payload field** names are subject to it. Keywords (§2.2, including `void` and `never`) cannot be field names at all: the parser rejects them first with `E0201`, full reserved words with `E0290` (§2.3).
- Field types **MUST NOT** be `[]T` (`E0530`).
- Field types **MUST NOT** be `void` or `never` (`E0426`, RFC-011): neither has a value that can be stored. Checked at declaration time, also if the struct is never used.
- In v0.0.2 field types **MUST NOT** be an array `[N]T` and **MUST NOT** be a struct or union that contains an array directly or indirectly (`E0424`: "arrays inside composite types are available in v0.0.3"). This prohibition is temporary; it is lifted in v0.0.3.
- A struct **MUST NOT** contain itself directly or indirectly, including through a union (`E0420`; struct `S { u: U }` with union `U { S1: S }` = `E0420`). All declaration prohibitions above are checked at declaration time, not at use time.
- A `pub` field's type **MUST** be a `pub` type (`E0312`: "make the type pub, or make this field private"). A private field may have a private type.
- A `pub` field may be read and written from another module, even if the struct has private fields.
- **A struct literal with at least one private field may only be written in the module that owns the struct** (`E0432`; the message names the blocking private field and suggests a `pub` constructor function, e.g. `order.new_order(...)`). A struct whose fields are all `pub` may be constructed with a literal anywhere. Copying an entire value (`p = q`, `p = f()`) is not subject to this prohibition.
- The `align(N)` syntax is written immediately after `struct`: `pub type S struct align(16) { ... }` (`align` is a contextual keyword, not a keyword). In v0.0.2 the parser recognizes it and the compiler rejects it with `E0290` ("align is available in v0.0.3"). The compiler never reorders fields.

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

- `enum` is a closed choice **with no data and no visible numeric value**. There is no enum ↔ integer or `bool` conversion (§6.7), also not through `widen`/`narrow`/`wrap`/`bitcast`. Size and memory representation are not guaranteed (§3.4; `layout` in the blueprint).
- At least one variant: empty enum = `E0421`. Duplicate variant names = `E0422`. Variant names are `PascalCase` by convention; variant names are not subject to the built-in name prohibition (§5.1). A variant named `ok` or `err` = `E0423` with hint `ok/err are reserved for result patterns; choose another variant name`, checked at declaration time, also if the enum is not used.
- Values are written `Mode.Auto`; from another module `m.Mode.Auto` (`pub` enum). A variant that does not exist = `E0425`.
- Operators: only `==` and `!=`, and only when both sides have the **same** enum type: different enums or an integer = `E0412`. Other operators do not apply to enums.
- An enum is a value type: it may be the type of a `const`/`var`, a struct field, a parameter (copy, `lend`, `lend mut`), a return value, an error payload, and `immune` (§4.6). Arrays of enum follow the v0.0.2 array restrictions.
- A private enum **MUST NOT** appear in a `pub` signature or field (`E0312`, rule A3).
- `match` on an enum: §10.6. Type-owned functions for an enum: §4.7.

## 4.4 Union

```gex
pub type Cmd union {
    Set: SetCmd,
    Target: i32,
    Status: void,
}
```

- `union` is a closed choice: each variant carries exactly one value of its type, or carries no data (`void`). Size and memory representation are not guaranteed (§3.4; `layout` in the blueprint).
- **Declarations** are checked at declaration time, also if the union is never used:
  - at least one variant; empty union = `E0421`;
  - duplicate variant names = `E0422` (the message names "variant" and the location of the first);
  - a union **MUST NOT** contain itself, directly (`L { Next: L }`) or indirectly through another struct or union (`E0420`);
  - in v0.0.2 variant types **MUST NOT** be an array `[N]T` or a struct/union that contains an array (`E0424`, temporary until v0.0.3, D-059);
  - variant types **MUST NOT** be `never` (`E0426`); `void` only means "variant without data";
  - variant types **MUST NOT** be `[]T` (`E0530`);
  - a `pub` union **MUST NOT** have a variant with a private type (`E0312`, rule A3 RFC-006);
  - a variant named `ok` or `err` = `E0423` with hint `ok/err are reserved for result patterns; choose another variant name`.
- Variant names are `PascalCase` by convention, not enforced (same as enum); variant names are not subject to the built-in name prohibition (§5.1), except `ok` and `err` (above). There are no additional prohibitions because of output names: the backend keeps output names from colliding, so variants named `tag`, `payload`, `Tag`, `None`, `p_Set`, and `Set` may exist in one union.
- **Construction:** `Cmd.Set(x)`, `Cmd.Target(2500)`; a `void` variant: `Cmd.Status` without parentheses. From another module: `m.Cmd.Set(x)`, `m.Cmd.Status`, only for a `pub` union (a private union of another module = `E0305`).
  - Arguments **MUST** have exactly the variant's type; there is no implicit conversion (`E0412`; a literal that does not fit = `E0410`).
  - The argument count **MUST** match the variant (`E0412`, same as a function call with the wrong number of arguments): a variant with data and no argument (`Cmd.Set`), a `void` variant with an argument (`Cmd.Status(1)`), or more than one argument (`Cmd.Set(1, 2)`). The message uses one pattern, `variant Set of union Cmd ...`.
  - The payload is not a reference: `Cmd.Set(lend x)` = `E0552` (§9 rule 1).
  - Arguments are evaluated exactly once, before the union is created. The union stores a **copy**: changing the source variable afterwards does not change the union.
  - A variant that does not exist (`Cmd.Nope(1)`, `Cmd.Nope`, `m.Cmd.Nope`) = `E0425`.
- Union contents can only be read through `match` (§10.6). Direct access `c.Set` = `E0412` (hint: `the data of a union is read with match`).
- A union is a value type: it may be the type of a `const`/`var`, a struct field, another union's payload, a parameter (copy, `lend`, `lend mut`), a return value, an error payload, and `immune` (§4.6). A `var` of union type may be replaced as a whole (`c = Cmd.Status;`). Arrays of union follow the v0.0.2 array restrictions.
- Operators: none. `==`/`!=` on a union = `E0414`.
- `match` on a union: §10.6. Type-owned functions for a union: §4.7.

## 4.5 Error set

See §11.1.

## 4.6 `immune`

```gex
pub immune MAX_USERS: u32 = 1_000;
pub immune ORIGIN: Point = Point { x: 0, y: 0 };
```

- Only at top level. `immune` inside a function = `E0201` with hint `immune is top-level only; inside a function use const`.
- Its value **MUST** be computable at compile time (`E0440`): literals, another `immune`, a field of an `immune` (`ORIGIN.x`), an enum value (`Mode.Off`, `m.Mode.Off`; RFC-008), a union construction whose arguments are constant (`Cmd.Status`, `Cmd.Set(5)`, `Cmd.Move(Point { x: 1, y: 2 })`, `Cmd.Set(LIMIT)`, `m.Cmd.Set(5)`; RFC-011), struct/array literals,
  and wrap/saturating/bitwise/comparison operators. Checked operators here are evaluated at compile time;
  if they fail, the result is a compile error (`E0441`).
- Float comparisons (`==`, `!=`, `<`, `<=`, `>`, `>=`) in an `immune` value are computed as at runtime: NaN is not equal to anything
  and every comparison with NaN is false except `!=`; `+0` equals `−0`; ±inf compares as a number; `f32` operands are compared
  as `f32`. Float operations in an `immune` value follow §6.3, including with no contraction.
- Forms not yet available (§6.2, §6.3, §6.7, §7; D-105 (1)) are also `E0290` in an `immune` value, with the same text:
  `immune K: f64 = (1.5 +? 2.0)?;`, `immune K: usize = 1 +| 2;`, and `narrow` from a float (previously `E0440`).
- A `usize` value **MUST** be the same on 32-bit and 64-bit targets (§7). Every `usize` operation in an `immune` value is computed for both widths; if
  the results differ, or a checked operation fails on only one width, `E0440` at that operation (the left operand for binary operators,
  the operator for unary), with the message `result of '-%' on usize depends on whether usize has 32 or 64 bits` and hint
  `an immune value must be the same on every target; use u64 for this value`. The operator names in the message are those of that operation. Examples:
  `0 -% 1`, `65536 *% 65536`, `65536 << 16`, `~0`, `-%1`, `(4294967295 +? 1)?`, and `A +% 1` with `immune A: usize = 4294967295;`.
  A checked operation that fails on both widths, for example `(0 -? 1)?`, remains `E0441`.
- The type **MUST NOT** be `[]T`.
- In v0.0.2 the type **MUST NOT** be an array or a struct that contains an array (`E0424`); the example `immune GREETING: [5]u8 = "hello";` applies from v0.0.3.
- The type of a `pub immune` **MUST** be a `pub` type (`E0312`).
- The type **MUST NOT** be `void` or `never` (`E0426` at the start of the declaration, §3.1).
- An `immune`'s type is checked before its value, and one `immune` reports at most one error (§16): `E0401`, `E0424`, `E0426`, and `E0312` beat `E0410`, `E0440`, and `E0441`.
- An `immune` of struct type is valid, including nested structs; its fields may be read in functions and in other `immune` values. `ORIGIN.x = 5` = `E0502` and `lend mut ORIGIN` = `E0550`.
- An `immune` of union type is valid (`pub immune DEFAULT_CMD: Cmd = Cmd.Status;`); its contents are read through `match DEFAULT_CMD { ... }`. `DEFAULT_CMD = ...` = `E0502` and `lend mut DEFAULT_CMD` = `E0550`. A construction argument that is not a constant = `E0440`.
- An `immune` literal that has a private field from another module = `E0432` (§4.2); such a constant is provided by the owning module.
- **Guarantee boundary**:
  - **Guaranteed by the language:** no Gear-X code, including blueprints, can write through the name of an `immune` (`E0502`, `E0550`). This rule
    **MUST** still hold when blueprints, raw, and FFI arrive (v0.2): a blueprint **MUST NOT** take a writable address of an `immune`.
  - **Not guaranteed:** physical location (`.rodata`, flash, RAM) and protection from raw pointers or external C code. That is the concern of the target,
    linker, and later `layout` in the blueprint (v0.0.6). In v0.0.2 `immune` is translated to C `static const`; its placement is determined by the
    target and linker (on many AVR chips, `const` data is copied to RAM; with optimization, the value may be folded).
- In v0.1 there is no `const` or `var` at top level. **There is no mutable global state.**

## 4.7 `Inject` Block (type-owned functions)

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

- `Inject: Name { ... }` is a top-level declaration **without** visibility (`pub Inject:` = `E0201`, §4). `Name` **MUST** be a user-made `struct`, `enum`, or `union` type in the **same module**; primitive types, error sets, and types from other modules = `E0313`; an unknown name = `E0307`. `Inject` for a `union` is valid since RFC-011 (the temporary `E0290` rule is revoked).
- At most one `Inject` block per type (`E0314`). The block's contents are **only** functions (`E0245`), each private or `pub` (§4) and following all rules of §4.1.
- Two functions with the same name in one block = `E0306` (no overloading). Function names **MUST NOT** equal the name of a **member** of that type, field or variant (`E0315`; for variants rule P7, RFC-008: `Mode.Auto` already means the variant). In an enum function with `self: lend mut`, `self = Mode.Manual;` is valid and `match self { ... }` is valid; `Mode.Auto.f()` = `E0553` (temporary value). Same for a union: `self = Cmd.Status;` and `match self { ... }` are valid; `Cmd.Status.f()` and `Cmd.Set(1).f()` = `E0553`; a function name equal to a variant name = `E0315`.
- **Receiver.** A function with a receiver writes the receiver keyword (§2.2) as the **first** parameter with a mode only: `self: lend` or `self: lend mut`. Its type is not written; its type is always `Name`. With a type = `E0241`; without a mode = `E0242`; not the first parameter = `E0243`; in a function outside an `Inject` block = `E0244`; the receiver keyword used as any name = `E0240`. Error messages about a receiver always mention the word "receiver" and its keyword.
- There are no type aliases (`Self`). Fields and other functions are accessed only through `self.`; a bare field name never means `self.field`.
- `self: lend` = read reference (`self.value = ...` = `E0551`); `self: lend mut` = write reference. There is no copy receiver.
- A function without a receiver (for example `new`) is a regular function; `new` is not a special name and there is no automatic constructor.
- Calls (§6.10): a `self: lend` function only via `o.f(...)`; a `self: lend mut` function only via `mut o.f(...)`; a function without a receiver only via `Type.f(...)` (across modules `module.Type.f(...)`). Without `mut` for `self: lend mut` = `E0570`; `mut` elsewhere = `E0571`; wrong-kind forms (`Type.f(lend o)`, `o.new()`) = `E0572`; `mut` not followed by `place.f(...)` = `E0246`; a name not in the block = `E0317`.
- `o` **MUST** be a place (§9 rule 2). A temporary value receiver (`make().get()`, `a[i]?.get()`) = `E0553`, also for read functions; reading a field from a temporary value (`make().x`) remains valid.
- The receiver is the first reference argument: `o.f(a)` = `f(lend o, a)` and `mut o.f(a)` = `f(lend mut o, a)`, with all the rules and codes of §9 (`E0550`, `E0553`, `E0554`). Inside the function, `mut self.g()` and `g(lend mut self)` only when `self: lend mut`.
- Visibility: a private type **MUST NOT** have a `pub` function in its `Inject` block, and a `pub` function **MUST NOT** use a private type in its signature, including a private error set in `-> T ? E` (`E0312`, RFC-012). A private function from another module = `E0305`. Functions in the block may use private fields of its type (same module); another module cannot add functions to that type.
- Static dispatch: one call = one function known at compile time; no interfaces, inheritance, or vtables. The cost of `o.f()` is the same as `f(lend o)`.
- An `Inject` block is outside `Obey` and cannot be changed by a blueprint. `Inject` is not dependency injection.
