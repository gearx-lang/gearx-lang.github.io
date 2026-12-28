# 7. Conversions

There are no implicit conversions at all. Only four built-in functions, each with one meaning: `widen` (certain),
`narrow` (checked), `wrap` (modulo 2^N), `bitcast` (same bit pattern, different sign). **The destination type is taken from context** (§6.8); without context: `E0403`.

| Function | Valid only when | Result |
|---|---|---|
| `widen(x)` | Every source value can certainly be represented in the destination, and the types differ | `T`, same value, cannot fail |
| `narrow(x)` | Types differ and `widen` is **not** valid (checked conversion); float → integer; `f64` → `f32` (the two float forms are not yet available until v0.0.4, `E0290`, D-105) | `T ? ArithE` |
| `wrap(x)` | Integer → integer, destination bits **fewer** than source bits | `T`, value modulo 2^N (top bits discarded, two's complement) |
| `bitcast(x)` | Integer → integer, **same** bits, **different** sign (`i8`↔`u8`, `i16`↔`u16`, `i32`↔`u32`, `i64`↔`u64`) | `T`, same bit pattern |

- **Partition:** for every pair of **distinct** integer types, exactly one of `widen` (certain to succeed) or `narrow` (checked) is valid for a value-preserving conversion. `wrap` and `bitcast` are the two bit-level forms. `narrow` means "checked, can fail", not "narrower": `i16 → u64` and `i32 → u32` are also `narrow`.
- Same source and destination type = `E0450` (conversion unnecessary; remove the call), for the types accepted by that function: integers for all four, float for `widen` and `narrow`.
- A function that is invalid for the type pair = `E0450`; the message names one valid function, following the intent of the wrongly used function. Source or destination not an integer/float = `E0412`. Numeric pairs outside the function's forms are also `E0412`: `wrap` and `bitcast` with a float on either side (also the same float on both sides), and `narrow` with a float other than float → integer and `f64` → `f32`. `widen` with a float that is not certainly exact = `E0450` (details below). `E0412` hint by type kind: `bool` `there are no conversions between bool and integers; use if or match`; enum `an enum has no numeric value; use match`; struct `a struct has no numeric value; convert its fields one by one`; union `a union has no numeric value; read it with match or build it from a variant`. The hint is taken from the source kind; if the source is not one of those four kinds, from the destination kind. Other kinds (numbers, arrays, error sets, results) have no hint.
- `bitcast` for `uN` with N other than 8/16/32/64 is invalid: there is no signed type of that width.
- **`usize`** is considered possibly 32 **or** 64 bits; every rule above must be valid at **both** widths, so a program is never valid on one platform and an error on another platform. `u8`/`u16`/`u32`/`uN` (N ≤ 32) → `usize` and `usize` → `u64` = `widen`; `u64` → `usize`, `usize` → `u32`, `iN` → `usize`, `usize` → `iN` = `narrow`; `wrap` only when the destination is narrower at both widths (`usize` → `u16`); `bitcast` with `usize` is never valid.

Details of `widen` (`E0450` if invalid):

- `uM → uN` if N > M; `iM → iN` if N > M; `uM → iN` if N > M. The same type is invalid.
- Integer → float only when certainly exact: width ≤ 24 bits → `f32`, ≤ 53 bits → `f64`
  (example: `i32 → f64` is legal, `i64 → f64` is not).
- `f32 → f64`.

Details of `wrap`:

- `wrap(x)` = the value of `x` modulo 2^N in the destination type (N = destination width, smaller than the source width), read as the destination type: `wrap(300: u16)` to `u8` = 44; `wrap(-1: i16)` to `u8` = 255. This meaning is consistent with the operators `+%` `-%` `*%`.
- The result of `wrap` is identical to Rust `as` and Zig `@truncate`, and to C for unsigned destinations. For narrower signed destinations,
  C11 §6.3.1.3p3 calls it implementation-defined; Gear-X guarantees the result is the same in all C compilers.
- `trunc` is not a conversion function; that name is reserved (§5.1).

Details of `narrow`:

- Integer → integer: `Overflow` if the value does not fit. Example: `i32` → `u32` (negative = `Overflow`), `u64` → `i64`, `i16` → `u64`.
- Float → integer: rounded toward zero; `NotFinite` for `NaN`/`inf`; `Overflow` if outside the range.
- `f64 → f32`: round-to-nearest-even; `Overflow` if the result is infinite while the source is finite.
- The two float forms above (float → integer, including `usize`, and `f64` → `f32`) are **not yet available** until float is certified (v0.0.4):
  `E0290` `narrow() from f64 to i64 is not available yet`, with no hint. Other forms with float remain as above: same type
  `E0450`, pairs outside the forms `E0412`.

Details of `bitcast`:

- The bit pattern is preserved, read as the destination type: `bitcast(-1: i8)` to `u8` = 255; `bitcast(200: u8)` to `i8` = -56. `bitcast` float ↔ integer does not exist yet (v0.0.4).
- **A widening that changes sign is written in two steps; the order expresses the meaning:**
  ```gex
  const x: i8 = -1;
  const a: i16 = widen(x);
  const sign_ext: u16 = bitcast(a);   // sign-extend: 65535
  const b: u8 = bitcast(x);
  const zero_ext: u16 = widen(b);     // zero-extend: 255
  ```

There is no conversion between `bool`, enums, and integers in v0.1, not even via `wrap`, `narrow`, or `bitcast`: source or destination
`bool` = `E0412`. Use `if` or `match`.
