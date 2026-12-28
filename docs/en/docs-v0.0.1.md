# Language Fundamentals

## Table of contents

- [1. Getting started](#1-memulai)
- [2. Lexical and literals](#2-leksikal)
- [3. Types and value bounds](#3-tipe)
- [4. Functions and the end of a body](#4-fungsi)
- [5. Bindings and names](#5-binding)
- [6. Integer operators](#6-operator)
- [7. Bitwise, logic, and precedence](#7-shift-logika)
- [8. Explicit conversion](#8-konversi)
- [9. Control flow and labels](#9-kontrol)
- [10. Main, never, and panic](#10-panic)
- [11. Errors, propagation, and match](#11-error)
- [12. Standard output](#12-output)
- [Appendix A — Error codes](#lampiran-a--kode-error)

<a id="1-memulai"></a>

## 1. Getting started


A project requires rotor.toml and src/main.gex. The package name determines the executable name. `use std;` makes standard output available. The 0.0.x CLI version follows the tested release, not the spec draft number.

**Syntax.** Use `pub fn main() -> void ? std.IoE` when output can fail. The `void` success value does not need to be written.

Example `rotor.toml` configuration:

```toml
[package]
name = "qa"
version = "0.0.1"

[build]
entry = "src/main.gex"
cc = "/usr/bin/gcc"
cflags = "-O0"
out = "build"
```

**Example.**

```gex
use std;

pub fn main() -> void ? std.IoE {
    std.print("hello, gear-x\n")?;
    return;
}
```

stdout:

```text
hello, gear-x
```


Exit: `0`.

**Rejected by the compiler.**

```gex
// expect: E0307
pub fn main() -> void ? std.IoE {
    std.print("x")?;
}
```

Compiler error message:

```text
src/main.gex:2:24: error[E0307]: module "std" is used without 'use std;'
    hint: add 'use std;' at the top of the file
```

**Under the hood.** Translated code forms a main shim, calls the Gear-X function, then calls `_Exit(0)` on success or `_Exit(1)` on error.


**Note.** The five required package/build configuration keys must be present; `out` in this example is always `build`. The version number is package metadata.

<a id="2-leksikal"></a>

## 2. Lexical and literals


Identifiers are ASCII and case-sensitive. Files are stored as UTF-8 without BOM; Unicode may appear in strings and comments. Escapes state bytes explicitly.

**Syntax.** Characters use single quotes, strings use double quotes. Comments use `//`. A character literal is always an ASCII u8. Numbers may use a single `_` between two digits.

**Example.**

```gex
use std;
pub fn main() -> void ? std.IoE {
    const code: u8 = '\x41';
    std.print("Halo, dunia: é\\n")?;
    std.print_uint(widen(code))?;
    std.print("\n")?;
}
```

stdout:

```text
Halo, dunia: é\n65
```


Exit: `0`.

**Rejected by the compiler.**

```gex
// expect: E0101
pub fn main() -> void {
    const value: u8 = 1__0;
}
```

Compiler error message:

```text
src/main.gex:3:23: error[E0101]: '_' in 1__0 does not stand alone between two digits
    hint: write one '_' at a time, between two digits, as in 1_000 or 0xFFFF_FFFF
```

**Under the hood.** Strings in translated code store bytes with an explicit length; a NUL byte is not an end-of-output marker.


**Note.** The output above intentionally contains two backslash-and-n characters before 65. Files that are not UTF-8 are still accepted along some paths: see QA-0.0.1-001; that is a bug, not permitted syntax.

[UTF-8 finding QA-0.0.1-001](../findings/v0.0.1/QA-0.0.1-001.md).

<a id="3-tipe"></a>

## 3. Types and value bounds


uN is available for N=1..64; signed types are available as i8/i16/i32/i64. There are no implicit conversions. Annotations make value ranges checkable before runtime.

**Syntax.** u7 covers 0..127, i8 covers -128..127. bool, void, and never have roles distinct from integers.

**Example.**

```gex
use std;
pub fn main() -> void ? std.IoE {
    const bits: u7 = 127;
    const low: i8 = -128;
    std.print_uint(widen(bits))?; std.print("\n")?;
    std.print_int(widen(low))?; std.print("\n")?;
}
```

stdout:

```text
127
-128
```


Exit: `0`.

**Rejected by the compiler.**

```gex
// expect: E0410
pub fn main() -> void {
    const value: u7 = 128;
}
```

Compiler error message:

```text
src/main.gex:3:23: error[E0410]: literal value '128' does not fit in u7 (range [0, 127])
```

**Under the hood.** uN uses a matching numeric container and restricts operations that need it to N bits.


**Note.** Literal values outside the range are rejected before translated code is built. QA numeric testing covers all 68 integer types.

<a id="4-fungsi"></a>

## 4. Functions and the end of a body


Top-level functions are private by default; add `pub` to make a function usable from another module. A value-returning function must return a value along all paths; a void function may reach the end of its body as success.

**Syntax.** Parameters are written name: T; the result follows ->. Values from function calls must not be discarded without a rule that permits it.

**Example.**

```gex
use std;
fn twice(value: u8) -> u8 { return value +% value; }
fn empty() -> void {}
pub fn main() -> void ? std.IoE { empty(); std.print_uint(widen(twice(9)))?; std.print("\n")?; }
```

stdout:

```text
18
```


Exit: `0`.

**Rejected by the compiler.**

```gex
// expect: E0510
fn value(flag: bool) -> u8 { if flag { return 1; } }
pub fn main() -> void {
    
}
```

Compiler error message:

```text
src/main.gex:2:1: error[E0510]: function "value" must explicitly return a value along all execution paths
    hint: add return statement before the end of the function body
```

**Under the hood.** Named functions in translated code are prefixed with package/module names; private functions (without `pub`) become static.


**Note.** Recursion is not certified in v0.0.1. RFC-003 is still a draft at this commit; no E0512 is active.

<a id="5-binding"></a>

## 5. Bindings and names


const cannot be reassigned; var can. Both must be initialized. The prohibition on shadowing prevents a name from silently changing meaning.

**Syntax.** Use `const name: T = value;` or `var name: T = value;`. Assignment uses `=`.

**Example.**

```gex
use std;
pub fn main() -> void ? std.IoE {
    const start: u16 = 4;
    var value: u16 = start;
    value = value +% 3;
    std.print_uint(widen(value))?; std.print("\n")?;
}
```

stdout:

```text
7
```


Exit: `0`.

**Rejected by the compiler.**

```gex
// expect: E0502
pub fn main() -> void {
    const value: u8 = 1; value = 2;
}
```

Compiler error message:

```text
src/main.gex:3:26: error[E0502]: cannot assign to immutable 'const' binding "value"
```

**Under the hood.** Bindings become local values in translated code; this example does not need the heap.


**Note.** Type inference requires clear context. An integer literal without context has no default type.

<a id="6-operator"></a>

## 6. Integer operators


The overflow choice must be written: % for wrap, | for saturation, ? for error. That choice changes the result and the cost.

**Syntax.** For addition, subtraction, multiplication: +% / -% / *%, +| / -| / *|, +? / -? / *?. Division and remainder use /? and %?.

**Example.**

```gex
use std;

fn explain(e: ArithE) -> void ? std.IoE {
    match e {
        Overflow => std.print("O\n")?,
        DivZero => std.print("D\n")?,
        NotFinite => std.print("N\n")?,
    }
}

pub fn main() -> void ? std.IoE {
    const value: u8 = 255;
    std.print_uint(widen(value +% 1))?; std.print("\n")?;
    std.print_uint(widen(value +| 1))?; std.print("\n")?;
    match (value +? 1) { ok(_) => std.print("unexpected\n")?, err(e) => explain(e)?, }
}
```

stdout:

```text
0
255
O
```


Exit: `0`.

**Rejected by the compiler.**

```gex
// expect: E0102
pub fn main() -> void {
    const value: u8 = 1 + 2;
}
```

Compiler error message:

```text
src/main.gex:3:25: error[E0102]: plain '+' operator is not allowed
    hint: use '+%', '+|', '+?', or '+~'
```

**Under the hood.** Wrap uses unsigned arithmetic/masking; saturation uses a clamping helper; checked carries an error tag. The QA report includes the translated code and assembly of the u32 function.


**Note.** The letter O in the example is printed by the explain helper for ArithE.Overflow. That is the example program's choice, not an automatic runtime error format.

<a id="7-shift-logika"></a>

## 7. Bitwise, logic, and precedence


Shift counts are bounded by the type so shifting does not depend on the target language's UB rules. Logical operators use and, or, and not so intentions are readable.

**Syntax.** For u8, a variable shift count must be u3. A uN that is not a power of two only accepts literal counts within range. Mixing and/or requires parentheses.

**Example.**

```gex
use std;
pub fn main() -> void ? std.IoE {
    const value: u8 = 128; const count: u3 = 1;
    std.print_uint(widen(value << count))?; std.print("\n")?;
    std.print_bool((true and not false) or false)?; std.print("\n")?;
}
```

stdout:

```text
0
true
```


Exit: `0`.

**Rejected by the compiler.**

```gex
// expect: E0417
pub fn main() -> void {
    const value: u8 = 1; const amount: u8 = 1; const result = value << amount;
}
```

Compiler error message:

```text
src/main.gex:3:72: error[E0417]: shift count type mismatch: shifting u8 requires u3, got u8
```

**Under the hood.** Left shift on u8 is wrapated back to eight bits; 128 << 1 yields 0.


**Note.** The right operand of and/or must not contain a function call, including functions that appear pure. Use a separate statement for explicit evaluation.

<a id="8-konversi"></a>

## 8. Explicit conversion


Implicit conversions are not allowed. widen guarantees every value of the source type fits; narrow checks the value at runtime; wrap takes the value modulo 2^N when the target type is narrower; bitcast preserves the bit pattern with different signedness.

**Syntax.** The result type is determined by context, for example a binding annotation or return. narrow returns a result with ArithE and must be handled. wrap is only valid when the target type is narrower, while widen and bitcast cannot fail.

**Example.**

```gex
use std;

fn explain(e: ArithE) -> void ? std.IoE {
    match e {
        Overflow => std.print("O\n")?,
        DivZero => std.print("D\n")?,
        NotFinite => std.print("N\n")?,
    }
}

fn small(value: u16) -> u8 ? ArithE { return narrow(value)?; }
pub fn main() -> void ? std.IoE {
    const negative: i8 = -1;
    const extended: i16 = widen(negative);
    const bits: u16 = bitcast(extended);
    std.print_uint(widen(bits))?; std.print("\n")?;
    match small(256) { ok(_) => std.print("unexpected\n")?, err(e) => explain(e)?, }
}
```

stdout:

```text
65535
O
```


Exit: `0`.

**Rejected by the compiler.**

```gex
// expect: E0450
pub fn main() -> void {
    const value: u16 = 1; const result: u8 = widen(value);
}
```

Compiler error message:

```text
src/main.gex:3:46: error[E0450]: illegal widen conversion from 'u16' to 'u8'
    hint: widen is only legal when the target type is guaranteed to represent all source values without data loss
```

**Under the hood.** The example i8(-1) to u16 through widen then bitcast yields 65535. bitcast preserves the bit pattern after sign-extension; for zero-extension, bitcast to u8 then widen.


**Note.** wrap is only valid when the target type is narrower than the source type; bitcast is only for signed and unsigned integers of the same bit width. The QA matrix tests all 4,624 type pairs.

<a id="9-kontrol"></a>

## 9. Control flow and labels


Ranges evaluate their bounds once from left to right. Labels are required to distinguish break/continue targets in nested loops.

**Syntax.** for uses the half-open interval a..b. Loops can be given `name:`; write `break name;` or `continue name;` for a clear target.

**Example.**

```gex
use std;
pub fn main() -> void ? std.IoE {
    var total: u16 = 0;
    outer: for a: u8 in 0..3 {
        inner: for b: u8 in 0..4 {
            if b == 2 { continue inner; }
            if a == 2 { break outer; }
            total = total +% 1;
        }
    }
    std.print_uint(widen(total))?; std.print("\n")?;
}
```

stdout:

```text
6
```


Exit: `0`.

**Rejected by the compiler.**

```gex
// expect: E0560
pub fn main() -> void {
    loop { loop { break; } }
}
```

Compiler error message:

```text
src/main.gex:3:19: error[E0560]: break in nested loop requires a label
    hint: specify target loop label: 'break label;'
```

**Under the hood.** Translated code stores the range bounds and uses labels for nested flow. Checked values are stored before use on subsequent paths.


**Note.** An empty range does not run the body. Unbounded loops are tested with a timeout; a deliberate timeout is not treated as a normal program exit.

<a id="10-panic"></a>

## 10. Main, never, and panic


panic stops immediately, without unwinding. The hosted shim and panic use _Exit so they do not trigger the target runtime's flush/atexit.

**Syntax.** panic is a statement with a u32 code. main must be `pub`, takes no parameters, and may return void, void ? E, or never.

**Example.**

```gex
pub fn main() -> never {
    panic(0x2a);
}
```

stdout: empty (0 bytes).

stderr:

```text
panic: 0x0000002a at src/main.gex:2:5
```

Exit: `101`.

**Rejected by the compiler.**

```gex
// expect: E0412
pub fn main() -> void {
    const value: u64 = 4294967297; panic(value);
}
```

Compiler error message:

```text
src/main.gex:3:42: error[E0412]: panic code must be u32, got u64
    hint: use wrap(value) or narrow(value) to convert u64 to u32
```

**Under the hood.** The runtime writes an eight-digit hex code and the source position to stderr, then calls `_Exit(101)`.


**Note.** This example intentionally exits 101. A nonzero value does not always mean a test failed; output must be compared with the case expectations.

<a id="11-error"></a>

## 11. Errors, propagation, and match


A closed error set makes failure paths visible. The ? operator only propagates an identical set; match handles success and failure branches explicitly.

**Syntax.** A signature is written `-> T ? ArithE`. Use `(operation)?` for propagation or `match result { ok(v) => ..., err(e) => ... }` for handling.

**Example.**

```gex
use std;

fn explain(e: ArithE) -> void ? std.IoE {
    match e {
        Overflow => std.print("O\n")?,
        DivZero => std.print("D\n")?,
        NotFinite => std.print("N\n")?,
    }
}

fn increment(value: u8) -> u8 ? ArithE { return (value +? 1)?; }
pub fn main() -> void ? std.IoE {
    match increment(254) { ok(value) => { std.print_uint(widen(value))?; std.print("\n")?; }, err(e) => explain(e)?, }
    match increment(255) { ok(_) => std.print("unexpected\n")?, err(e) => explain(e)?, }
}
```

stdout:

```text
255
O
```


Exit: `0`.

**Rejected by the compiler.**

```gex
// expect: E0602
fn increment(value: u8) -> u8 ? ArithE { return (value +? 1)?; }
pub fn main() -> void {
    const value = increment(1);
}
```

Compiler error message:

```text
src/main.gex:4:19: error[E0602]: fallible result of type 'u8 ? ArithE' cannot be stored directly in a binding
    hint: handle immediately with '?', '?(Surface)', or 'match'
```

**Under the hood.** Translated code uses a result struct containing the value, error tag, and is_err. Propagation becomes a flag check and early return.


**Note.** The example main uses std.IoE, so ArithE is handled with match. User-defined error sets and surface are not certified in v0.0.1.

<a id="12-output"></a>

## 12. Standard output


Standard output uses typed functions. Programs do not write target-language format strings. A write failure becomes std.IoE.WriteFailed.

**Syntax.** std.print/std.eprint accept string literals; std.print_uint accepts u64, std.print_int accepts i64, std.print_bool accepts bool. Widen smaller integers explicitly.

**Example.**

```gex
use std;
pub fn main() -> void ? std.IoE {
    std.print("ok=")?; std.print_bool(true)?; std.print("\n")?;
    std.eprint("catatan\n")?;
}
```

stdout:

```text
ok=true
```

stderr:

```text
catatan
```

Exit: `0`.

**Rejected by the compiler.**

```gex
// expect: E0412
pub fn main() -> void {
    const value: u16 = 'A';
}
```

Compiler error message:

```text
src/main.gex:3:5: error[E0412]: type mismatch in binding "value": expected u16, got u8
```

**Under the hood.** The hosted runtime uses repeated write calls, handling EINTR, partial writes, and failures. The integer formatter uses a local buffer and bounded snprintf.


**Note.** The following negative example shows the output type prerequisite: a character is always u8; assigning it directly to u16 is invalid. It is not a write-failure case. Write failures are tested in the system and memory areas.

## Appendix A — Error codes

This table contains the codes actually observed in the final suite's negative cases. It is not a copy of the entire draft catalog, which also includes features for later releases. Complete messages and positions are in each case's log; wording changes do not automatically change the code contract.

| Code | Rejected example case |
|---|---|
| E0101 | [negative/153_literal_0](../cases/v0.0.1/negative/153_literal_0/src/main.gex) |
| E0102 | [negative/143_operator_1](../cases/v0.0.1/negative/143_operator_1/src/main.gex) |
| E0103 | [negative/147_operator_5](../cases/v0.0.1/negative/147_operator_5/src/main.gex) |
| E0104 | [negative/149_operator_7](../cases/v0.0.1/negative/149_operator_7/src/main.gex) |
| E0105 | [negative/150_operator_8](../cases/v0.0.1/negative/150_operator_8/src/main.gex) |
| E0106 | [negative/151_block_comment](../cases/v0.0.1/negative/151_block_comment/src/main.gex) |
| E0231 | [negative/262_if_expression_no_else](../cases/v0.0.1/negative/262_if_expression_no_else/src/main.gex) |
| E0290 | [negative/180_reserved_pg](../cases/v0.0.1/negative/180_reserved_pg/src/main.gex) |
| E0301 | [negative/231_no_visibility](../cases/v0.0.1/negative/231_no_visibility/src/main.gex) |
| E0306 | [negative/209_builtin_top_u1](../cases/v0.0.1/negative/209_builtin_top_u1/src/main.gex) |
| E0307 | [negative/234_underscore_digit_identifier](../cases/v0.0.1/negative/234_underscore_digit_identifier/src/main.gex) |
| E0401 | [negative/138_unknown_u65](../cases/v0.0.1/negative/138_unknown_u65/src/main.gex) |
| E0403 | [negative/237_no_context](../cases/v0.0.1/negative/237_no_context/src/main.gex) |
| E0410 | [negative/001_u1_above_max](../cases/v0.0.1/negative/001_u1_above_max/src/main.gex) |
| E0412 | [negative/240_different_types](../cases/v0.0.1/negative/240_different_types/src/main.gex) |
| E0413 | [negative/242_numeric_condition](../cases/v0.0.1/negative/242_numeric_condition/src/main.gex) |
| E0416 | [negative/243_signed_shift](../cases/v0.0.1/negative/243_signed_shift/src/main.gex) |
| E0417 | [negative/244_shift_wrong_type](../cases/v0.0.1/negative/244_shift_wrong_type/src/main.gex) |
| E0450 | [negative/247_bad_widen](../cases/v0.0.1/negative/247_bad_widen/src/main.gex) |
| E0501 | [negative/250_no_initializer](../cases/v0.0.1/negative/250_no_initializer/src/main.gex) |
| E0502 | [negative/251_assign_const](../cases/v0.0.1/negative/251_assign_const/src/main.gex) |
| E0503 | [negative/210_builtin_local_u1](../cases/v0.0.1/negative/210_builtin_local_u1/src/main.gex) |
| E0510 | [negative/255_missing_return](../cases/v0.0.1/negative/255_missing_return/src/main.gex) |
| E0511 | [negative/256_never_fallthrough](../cases/v0.0.1/negative/256_never_fallthrough/src/main.gex) |
| E0520 | [negative/258_logical_call_rhs](../cases/v0.0.1/negative/258_logical_call_rhs/src/main.gex) |
| E0521 | [negative/259_mixed_logic](../cases/v0.0.1/negative/259_mixed_logic/src/main.gex) |
| E0522 | [negative/260_comparison_chain](../cases/v0.0.1/negative/260_comparison_chain/src/main.gex) |
| E0525 | [negative/261_discard_return](../cases/v0.0.1/negative/261_discard_return/src/main.gex) |
| E0560 | [negative/263_break_outside](../cases/v0.0.1/negative/263_break_outside/src/main.gex) |
| E0601 | [negative/270_try_non_result](../cases/v0.0.1/negative/270_try_non_result/src/main.gex) |
| E0602 | [negative/271_unhandled_result](../cases/v0.0.1/negative/271_unhandled_result/src/main.gex) |
| E0603 | [negative/273_try_wrong_set](../cases/v0.0.1/negative/273_try_wrong_set/src/main.gex) |
| E0605 | [negative/274_try_in_infallible](../cases/v0.0.1/negative/274_try_in_infallible/src/main.gex) |
| E0610 | [negative/275_match_missing_arm](../cases/v0.0.1/negative/275_match_missing_arm/src/main.gex) |
| E0611 | [negative/276_match_duplicate_arm](../cases/v0.0.1/negative/276_match_duplicate_arm/src/main.gex) |
| E0612 | [negative/277_match_wildcard](../cases/v0.0.1/negative/277_match_wildcard/src/main.gex) |
| E0620 | [negative/280_return_error_wrong_set](../cases/v0.0.1/negative/280_return_error_wrong_set/src/main.gex) |
| E0701 | [driver/001_missing_name](../cases/v0.0.1/driver/001_missing_name/src/main.gex) |
| E0702 | [driver/006_unknown_key](../cases/v0.0.1/driver/006_unknown_key/src/main.gex) |
| E0703 | [driver/009_cc_absent](../cases/v0.0.1/driver/009_cc_absent/src/main.gex) |
| E0704 | [driver/011_entry_absent](../cases/v0.0.1/driver/011_entry_absent/src/main.gex) |
| E0705 | [negative/281_private_main](../cases/v0.0.1/negative/281_private_main/src/main.gex) |
| E0706 | [driver/010_cc_rejects](../cases/v0.0.1/driver/010_cc_rejects/src/main.gex) |
