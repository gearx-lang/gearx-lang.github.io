# Gear-X DevLog

A record of changes to the Gear-X language and compiler over time.

## Beta Release v0.0.1

### December 2, 2026

- Errors for non-UTF-8 bytes in character literals are now reported at the start of the literal, matching other character literal errors.

### November 30, 2026

- Checking of string contents, character literals, and comments was tightened. Escape errors are now reported at the `\` position, and a line break right after `\` ends the string.
- Bidirectional text direction characters inside strings and comments are handled safely in line with CVE-2021-42574 protection.

### November 27, 2026

- Raw text direction characters in strings and comments are now rejected with `E0101`.
- `u64` indices are never treated as safe without checks, and non-literal indices are considered able to overlap any other index.
- Build configuration was hardened: `build.out` segments starting with `-` or `@` are rejected, and the file path passed to the system compiler must be a valid relative or absolute path.
- Programs terminated by a signal now report exit code 128 + signal number instead of 255.

### November 26, 2026

- The `E0410` hint for `usize` literals now only appears when the value fits in `u64`; negative values and values above `18446744073709551615` no longer get a misleading hint.
- The hint text for mixed-type operands in `E0412` was adjusted to match compiler behavior.

### November 25, 2026

- Integer literals typed `f32` or `f64` are now rounded correctly regardless of length, and values that become infinite are reported as `E0410`.
- Float literals are rounded directly to the target type without double rounding.
- `usize` operations inside `immune` are no longer computed with 64-bit width, and width-dependent operations are rejected with `E0440`.
- Hints for arithmetic and overflow operations were made more accurate for the operand types.

### November 24, 2026

- `usize` literals must fit in 32 bits; larger values are rejected with `E0410` and a suggestion to use `u64`.
- Float literals that overflow or become zero after rounding are rejected with `E0410`, including inside `immune`.
- Conversion hints for mixed-type operands now name the correct conversion function for the left operand, then the right.
- Saturating and checked arithmetic operators on `usize` and float, as well as some narrowing float conversions, are temporarily rejected with `E0290` until the next release.

### November 23, 2026

- Conversion hints on `E0412` now only appear for bool, enum, struct, and union.
- Using `wrap` and `bitcast` with floats, and unsupported `narrow` cases, are reported with `E0412`; converting to the same type uses `E0450`.
- The error message for `#[blueprint]` was fixed to say it is not available yet rather than not available in v0.1.
- Integer type names only accept canonical spelling; names like `u08` are rejected with a hint for the correct spelling.
- Error messages for `return error`, built-in module names, and unknown error variants were made clearer.

### November 22, 2026

- The `std` module name and conflicting built-in names are now reported with `E0308` and a hint.
- The hint on `E0105` no longer points users to `#[blueprint]`.
- A binding of the wrong type in `return error e;` is reported as `E0620`.
- Duplicate source variants in `surface` are reported as `E0611`, `#[sail]` is rejected with `E0290`, and `#!` produces only one error.
- The hint for build error `E0706` now mentions a possible compiler bug or system compiler limitation.

### November 21, 2026

- The language was cleaned up: `pub` is a new keyword and visibility is private by default.
- `ok` and `err` are no longer keywords and can be used as ordinary names.
- `#[blueprint]` is limited to the memory domain only.
- The entry point must be written as `pub fn main`.
- The `wrap` conversion function replaces `trunc`.
- Visibility rules for fields, variants, error sets, and cross-module construction were clarified, including error codes `E0201`, `E0305`, `E0503`, `E0613`, and `E0705`.
- All code examples were updated to follow the new rules.

### November 19, 2026

- The language specification document was cleaned up and its filename simplified.
- `immune` rules were clarified, including read-only memory guarantees and use inside functions.
- `const` is only allowed inside functions; top-level `const` is rejected with `E0201`.
- `match` handling for `T ? E` results was clarified, and unknown error variants are now reported as `E0425`.
- Built-in error sets got stricter rules, including rejection of `[]E` with `E0427`.

### Early language history (v1 through v8.5)

- **v8.5** — The `Inject` keyword replaces `Injct`. User-defined error sets were detailed, including cross-module construction, error payloads, and error variant patterns.
- **v8.4** — Unions were detailed: recursion checks, cross-module construction, `immune` and `Inject` rules, and rejection of `void`/`never` in fields and error payloads.
- **v8.3** — `E0102` for plain operators is detected by the checker.
- **v8.2** — Four width conversion functions were defined: `widen`, `narrow`, `trunc`, and `bitcast`. `usize` is valid on 32-bit and 64-bit targets.
- **v8.1** — Evaluation order for referenced places and assignments was clarified; union construction requires exact argument types.
- **v8** — Enums were detailed, enum values became `immune` constants, `Inject` for enums was added, and `match` arm rules were unified.
- **v7** — Methods through `Inject` blocks, the `self` keyword, method calls, receiver reference access rules, and new error codes.
- **v6.1** — Editorial cleanup for the `void` and `never` names.
- **v6** — Structs in v0.0.2: field encapsulation, field assignment, `immune` struct types, and reserved field name restrictions.
- **v5** — Modules only directly in `src/`, output directory rules, sources must be regular files, symlink rejection, and a nesting depth limit of 128.
- **v4.1** — Module filename rules.
- **v4** — The `#[...]` domain sigil replaces `^[blueprint]`, XOR becomes the `^` operator, and `&`, `|`, `^` may not be mixed without parentheses.
- **v3.2 and v3.1** — Small table adjustments and a few specification sentence corrections.
