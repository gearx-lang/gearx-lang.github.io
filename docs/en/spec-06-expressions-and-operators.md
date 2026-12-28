# 6. Expressions and Operators

## 6.1 Principles

> An operation that can fail has no plain form. The intent MUST be written out.

- Both operands of a binary operator **MUST** have identical types (`E0412`). There is no type promotion.
  For arithmetic and bitwise operators the message is `cannot operate on u16 and u8 without explicit conversion`. The hint names a valid conversion function
  (§7) for the left operand to the right operand's type, in the order `widen`, `narrow`, `wrap`, `bitcast`, written with the text of that operand: with
  `a: u16` and `b: u8`, `a +% b` gives `use narrow(a) or wrap(a)`; with `a: u8` and `b: u16`, `use widen(a)`. If there is no valid function
  for the left operand, the right operand to the left operand's type (`a: f64`, `b: f32`, `a +~ b` → `use widen(b)`). If there is none on either side (`i64` and
  `f64`), no hint. Forms not yet available (`narrow` from float, D-105 (1)) are not named.
  The operand text is written as in other hints that name an expression: name, literal, field access, and parentheses as-is; calls as the
  called text followed by `(...)` (`g() +% b` → `use narrow(g(...)) or wrap(g(...))`); other expressions as `expression`
  (`~w +% b` → `use narrow(expression) or wrap(expression)`). The full source text for those hints is scheduled for v0.0.3.
- The result of an arithmetic operator has the same type as its operands.
- **Behavior does not depend on build mode.**

## 6.2 Integer arithmetic (all `uN`, `iN`, `usize`)

| Operator | Meaning | Result type |
|---|---|---|
| `a +% b`, `-%`, `*%` | Wrap modulo 2^N | `T` |
| `a +| b`, `-|`, `*|` | Saturate to the type's min/max bounds | `T` |
| `a +? b`, `-?`, `*?` | Checked | `T ? ArithE` (`Overflow`) |
| `a /? b` | Divide, rounded **toward zero** | `T ? ArithE` (`DivZero`; `Overflow` for `MIN /? -1`) |
| `a %? b` | Remainder; its sign follows `a` | `T ? ArithE` (`DivZero`; `Overflow` for `MIN %? -1`) |

- `/` and `%` have no wrap or saturating form.
- For `uN` with N other than 8/16/32/64, the bounds are 0 and 2^N − 1.
- Saturating `+|` `-|` `*|` on `usize` are **not yet available** until `usize` is certified (v0.0.4): `E0290`
  `saturating operator '+|' on usize is not available yet`, hint `use '+?' (checked) or '+%' (wrap)`.

## 6.3 Float arithmetic (`f32`, `f64`)

| Operator | Meaning | Result type |
|---|---|---|
| `a +~ b`, `-~`, `*~`, `/~` | Raw IEEE 754, the result may be `inf` / `NaN` | `T` |
| `a +? b`, `-?`, `*?`, `/?` | The result MUST be finite | `T ? ArithE` (`NotFinite`) |

- Rounding: round-to-nearest-even. No other mode in v0.1.
- **No contraction).** Each float operation is rounded separately to its type. Two operations are never fused into a single rounding
  (contraction, for example FMA for `a *~ b +~ c`), neither at compile time (`immune` values) nor at runtime. This guarantee holds with flags guaranteed by
  §12.3; flags that can violate it are warned about with `W0701`.
- `%?` on float = `E0415`.
- Checked operators `+?` `-?` `*?` `/?` on float are **not yet available** until float is certified (v0.0.4): `E0290`
  `checked operator '+?' on f64 is not available yet`, hint `use '+~' (IEEE arithmetic)` (the corresponding raw operator; D-105).
  The meaning in the table above applies from v0.0.4.

## 6.4 Bitwise and shift

| Operator | Applies to | Meaning |
|---|---|---|
| `a & b`, `a | b`, `a ^ b` | Integers (signed and unsigned) | Bitwise AND / OR / XOR |
| `~a` | Integer | Bitwise NOT |
| `a << n`, `a >> n` | **Unsigned only** (`E0416` for signed) | Shift; bits shifted out are discarded, incoming bits are 0 |

**Type of the shift amount `n`** (`E0417` if violated):

| Type of `a` | Accepted type of `n` |
|---|---|
| `u8` | `u3` |
| `u16` | `u4` |
| `u32` | `u5` |
| `u64` | `u6` |
| Other `uN`, `usize` | Constant literal with a value < N (for `usize`: < 32) |

With this rule, a shift by an amount exceeding the type's width is **impossible by type**.

**One way for one thing.** XOR is only `^` (there is no `xor` keyword, `E0108`). Bitwise NOT is only `~a`; prefix `^a` = `E0232`. There is no
AND-NOT operator: write `a & ~b` (`a &^ b` = `E0107`).

**Must not be mixed (`E0523`).** Adjacent `&`, `|`, `^` without parentheses must be of one kind. `a & b & c` is valid; `a & b | c`
is rejected, `(a & b) | c` is accepted. One diagnostic per chain, at the first operator whose kind differs from the chain's first operator.
Operators outside this family may be mixed: `a & b << 1` means `a & (b << 1)`, and `a ^ b == c` means `(a ^ b) == c`. `and` and
`or` are unaffected (§6.5, `E0521`).

## 6.5 Logic

| Operator | Applies to |
|---|---|
| `a and b`, `a or b` | `bool`, short-circuit |
| `not a` | `bool` |

- The right operand of `and` / `or` **MUST NOT** contain a function call (`E0520`). A call here is every form `nama(...)`: user
  functions and `std`, `len`, conversion functions (`widen`, `narrow`, `wrap`, `bitcast`), and data-carrying union construction `U.V(e)`, even if it has no side effects.
  Enum values and dataless union variants (`U.V`) are not calls.
  If side effects are needed, write it with `if`.
- `and` and `or` **MUST NOT** be mixed without parentheses (`E0521`): `a and b or c` is rejected, `(a and b) or c` is accepted.
- No truthiness: `if x` with `x` not `bool` = `E0413`.

## 6.6 Comparison

- `==` `!=` for: integer, float, `bool`, enum. **Not** for struct, union, array, slice, error (`E0414`).
- `<` `<=` `>` `>=` for: integer and float.
- Float follows IEEE: `NaN == NaN` is `false`.
- Comparisons **cannot be chained**: `a < b < c` = `E0522`.

## 6.7 Unary

| Operator | Applies to | Result type |
|---|---|---|
| `-?x` | Signed integer, float | `T ? ArithE` (`Overflow` for `-?MIN`; float `NaN` → `NotFinite`) |
| `-%x` | Integer | `T` (wrap; `-%MIN == MIN`; unsigned: 2^N − x) |
| `~x` | Integer | `T` |
| `not x` | `bool` | `bool` |

There is no plain `-x` (except negative literals §2.5) and no `+x`.

`-?x` on float is **not yet available** until float is certified (v0.0.4): `E0290` `checked negation '-?' on f64 is not available yet`,
with no hint.

## 6.8 Typing literals from context

**Literal** numbers, strings, array literals, **and `widen`/`narrow`/`wrap`/`bitcast` conversions** get a type from:

1. Binding annotation: `const x: u16 = 5;`
2. Parameter type when called: `f(5)` with `f(a: u8)`.
3. Function return type: `return 5;`
4. The other operand in a binary operator whose type is already known, on either side: `x +% 1` and `1 +% x` with
   `x: u32` → `1: u32`; `0 == x` with `x: u16` → `0: u16`. If both operands are literals, there is no context (`E0403`).
   For shift, the left operand gets its type from the outer context, and the right operand from the table in §6.4.
   This rule applies to conversions on **both sides** of a binary operator, including comparisons: `wrap(x) == b` and
   `b == wrap(x)` are both valid if `b` has a clear type. If there is no context from either side: `E0403`.
5. Field type in a struct literal, element type in an array literal, variant type in union construction.

If there is no context: `E0403`. There is no default type like `i32` in C.

Character literals are always `u8` (§2.5); a type from context means implicit conversion. `const c: u16 = widen('a');`

## 6.9 Precedence (high → low)

| Level | Operator | Associativity |
|---|---|---|
| 1 | Postfix: call `()`, field `.`, index `[]`, `?`, `?(S)` | Left |
| 2 | Prefix: `-?` `-%` `~` `not` | Right |
| 3 | `*% *| *? *~ /? %? /~` | Left |
| 4 | `+% +| +? +~ -% -| -? -~` | Left |
| 5 | `<< >>` | Left |
| 6 | `&` | Left |
| 7 | `^` | Left |
| 8 | `|` | Left |
| 9 | `== != < <= > >=` | Non-associative |
| 10 | `and` | Left |
| 11 | `or` | Left |

An important consequence: `?` binds tighter than binary operators. `a +? b?` means `a +? (b?)`, which is an error
because `b` is not a result (`E0601`). **Write `(a +? b)?`.**

`&` binds tighter than comparison (like Go and Rust, unlike C): `x & 1 == 1` means `(x & 1) == 1`. The same applies to `^`
and `|`.

Because `&`, `^`, and `|` may not be mixed without parentheses (`E0523`, §6.4), levels 6, 7, and 8 only determine their relation to
other operators (shift, arithmetic, comparison), not the relation among the three.

## 6.10 Other expressions

| Form | Meaning |
|---|---|
| `f(a, lend b, lend mut c)` | Function call (§9 for `lend`) |
| `s.field` | Struct field access |
| `o.f(a)`, `mut o.f(a)`, `T.f(a)` | Method call on a type (§4.7): receiver `self: lend`, receiver `self: lend mut`, no receiver |
| `T { f: e, ... }` | Struct literal. **All** fields are required exactly once (`E0430`). There are no default values. Fields are evaluated in written order (§6.11). Struct literal with private fields only in the owning module (`E0432`, §4.2) |
| `[a, b, c]` | Array literal. The number of elements MUST equal `N` from context (`E0431`) |
| `U.V(e)`, `U.V`, `m.U.V(e)`, `m.U.V` | Union construction; `m.U.V` for a `pub` union from module `m` |
| `E.V`, `m.E.V` (enum) | Enum value; `m.E.V` for a `pub` enum from module `m` |
| `if c { e1 } else { e2 }` | If-expression (§10.4) |
| `match x { ... }` | Match-expression (§10.6) |

Struct literals **MUST NOT** appear in an `if`/`while` condition or a `match` subject (`E0230`), anywhere inside it, except inside `( )`, `[ ]`, or
call arguments): `if (P { x: 3 }).x == 3 { }` and `if f(P { x: 3 }) { }` are valid, `if P { x: 3 }.x == 3 { }` = `E0230`.

## 6.11 Order of evaluation

- Expressions are evaluated left to right, in reading order: left operand before right operand, call arguments
  from left to right, and subexpressions before the expressions containing them.
- The right-hand side of `and` / `or` is evaluated only if the result is not yet determined by the left-hand side. Of the branches of an `if`-expression, only
  the selected branch is evaluated.
- If an operand of `?` fails, evaluation stops at that point and the error is propagated: effects that occurred before that point
  have already happened, those after it have not.
- The `for` range bounds are evaluated exactly once, `start` then `end`, before the first iteration.
