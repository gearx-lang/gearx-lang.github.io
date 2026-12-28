# 2. Lexical

## 2.1 Characters and identifiers

- Source files: UTF-8. Outside string literals and comments, only ASCII characters are allowed.
  Outside string literals and comments, one non-ASCII character is **one** `E0101` error naming that character.
  A UTF-8 byte order mark (`EF BB BF`) at the start of a file is also one `E0101` with the hint "save the file without a BOM"; it is not skipped
  silently.
- **Bytes that are not valid UTF-8 are rejected anywhere**: in identifiers, strings, character literals, comments, and between tokens
  (`E0101`, "byte 0xNN is not UTF-8"). A single contiguous run of bytes that does not form valid UTF-8 is **one** error,
  reported at its first byte (in a character literal: at the start of the literal, like all character literal errors, §2.5, Q-071); two runs separated by valid bytes are two errors. The lexer continues after that run without
  follow-on diagnostics. The `\xHH` escape in strings remains valid (its source is ASCII); valid UTF-8 in strings and comments is accepted and its bytes
  reach the output.
- **Bidirectional text characters** (U+202A through U+202E and U+2066 through U+2069) **MUST NOT** appear raw in string literals and comments (`E0101`):
  such a character makes the source display differently from what rotor reads ("Trojan Source"). Each such character is one `E0101` at its position, with the exact message
  `bidirectional text control character U+202E is not allowed in a string literal or comment` (four-digit hexadecimal code point in uppercase) and the exact hint
  `it can make the source display differently from what rotor reads; in a string, write its bytes with \xHH escapes`. The same byte can still be written in a string with `\xHH`.
  Other Unicode characters in strings and comments remain valid. Raw C0 control characters and DEL in strings and comments are not yet decided.
- **Every character in the contents of a string literal, character literal, and comment is checked at its own position before being read as an escape**. For every character, including the character immediately after `\`, the order is:
  1. End of line or end of file ends the string literal or character literal. A literal that is not closed is `unterminated string literal`
     or `unterminated character literal` at the start of the literal, even if that end of line is immediately after `\`.
  2. A byte that is not valid UTF-8: the byte message above, at the position of that byte; in a character literal at the start of the literal (§2.5, Q-071).
  3. In string literals and comments, a bidirectional text character: the bidirectional text character message above, at the position of that character. In a character literal, a character that
     is not ASCII: `character literal '<c>' is not ASCII` with hint `character literals hold ASCII only`, at the start of the literal; a character that is
     not printable is displayed as an escape (`'\u202e'`).
  4. Only after that is the character after `\` read as an escape (§2.5).

  A character rejected in steps 1 to 3 is not read as part of an escape: the preceding `\` gets no escape message, and reading continues
  after that character. So in a string, a `\` followed by U+202E is one `E0101` bidirectional text character at the position of U+202E; `\x` followed by U+202E is
  `E0101` bad hexadecimal escape at the position of `\` plus `E0101` bidirectional text character at its position. The character literal `'`, `\`, U+202E, `'` is one
  `E0101` `character literal '\u202e' is not ASCII`. This protection does not depend on the escape list. The list of nine bidirectional text characters is the same as
  the Trojan Source list (CVE-2021-42574).
- Whitespace is space, tab, CR, and LF. Other control characters (VT, FF, NUL, DEL, ESC) outside string literals and comments
  = `E0101`. Lines are counted from LF alone: CRLF is one line separator, a lone CR is only whitespace.
- Identifiers: `[A-Za-z_][A-Za-z0-9_]*`. Uppercase/lowercase carry no meaning to the compiler (they do not control
  visibility). `a` and `A` are two different names.
- `_` alone is not an identifier. It is used only as a discarded binding in patterns (`ok(_)`) and in `for _ in`.
- Style conventions (not checked by compiler v0.1): types `PascalCase`, functions and variables `snake_case`,
  enum/union/error variants `PascalCase`, `immune` `UPPER_SNAKE_CASE`.

## 2.2 Active keywords v0.1

```text
fn type struct enum union error
pub const var immune use test
return if else match loop while for in break continue panic
lend mut and or not true false void never
surface
Inject self
```

`Inject` opens the function block of a type (§4.7); its spelling is exact and case-sensitive, with no alias (`inject` and other spellings are ordinary identifiers). The old spelling `Injct` was replaced by RFC-012 with no transition period: `Injct: T { ... }` is an ordinary syntax error (`E0201`).
`self` is the **receiver keyword** (§4.7): its spelling is defined in one place and can be changed through an RFC without changing semantics. Other parts of the spec refer to it as the "receiver keyword".

**Not keywords.** The following words are ordinary identifiers outside their special places:

- `ok` and `err`: meaningful only as result variants in the `match` arm over `T ? E` (§10.6, §11.4). Elsewhere both are ordinary names:
  variables, parameters, fields, functions, modules.
- `blueprint`, `cpu`, `os`: domain names, only inside `#[...]` (§2.3, §11.5).
- `align`: only immediately after `struct` (§4.2).
- `pb` and `pv`: old visibility markers, now ordinary identifiers (`var pv: u8 = 0;` is valid). Written at the start of an item or field
  (`pb fn f`, `pv x: u8`) = `E0201` with hint `items are private by default; write pub for a public item`.

## 2.3 Reserved words and contextual keywords

**Fully reserved words** (11 words, rejected with `E0290` in any position, including as names):

```text
Obey sail anchor row cancel secret declassify budget range collect acute
```

The `E0290` message for a reserved word used as a name is neutral and promises no feature: `"sail" is a reserved word and cannot be
used as a name`. The message for features that are indeed postponed (for example `struct align`, §4.2) does not change.

**Contextual keywords** are special only in the places mentioned; elsewhere they are ordinary identifiers:

| Word | Special in | Meaning |
|---|---|---|
| `pg` `layout` `map` `mmio` `slot` `bind` `static` `noinit` | inside a `#[blueprint] { ... }` block | blueprint RFC (v0.0.6) |
| `asm` | inside a `#[cpu] { ... }` block | CPU domain (v0.2+) |
| `blueprint` `cpu` `os` | as a domain name inside `#[...]` | §11.5 |

Because all of `#[blueprint]`, `#[cpu]`, and `#[os]` are rejected in v0.1 (§11.5), the contextual keywords in this table are in practice ordinary names
in v0.1; the table records the places where they will later be special.

**Memory model keyword rule.** Memory model keywords **MUST** in the future be contextual inside `#[blueprint]`, never
fully reserved.

**Freed words:** `expand`, `targets`, `with`, `handle`, `gpu`, `ownership`, `own`, `linear`, `copy`, `move` are
ordinary identifiers.

`Obey` is reserved for memory rule approval blocks; the block awaits the blueprint RFC v0.0.6. Its spelling is exact and case-sensitive: `obey` and other spellings are ordinary identifiers. `Inject` is active since RFC-007 (§2.2, §4.7).

**Removed keyword.** `xor` is neither an active keyword nor a postponed feature: it is removed from the language. Using it any
where, as an operator or as a name, is `E0108` ("XOR is written `^`"), not `E0290`.

**Domain names.** Inside `#[...]` (§2.4), the names `blueprint`, `cpu`, and `os` are reserved (`E0290`, §11.5); other names, including `gpu`,
= `E0201`. Outside `#[...]` the three are ordinary identifiers.

## 2.4 Operators and punctuation

```text
+%  -%  *%          wrap (integer)
+|  -|  *|          saturation (integer)
+?  -?  *?  /?  %?  checked (integer and float, %? integer only)
+~  -~  *~  /~      raw IEEE (float)
&  |  ^  ~  <<  >>  bitwise (not is a keyword; XOR is written ^)
==  !=  <  <=  >  >=
=   .   ..   ,   :   ;   ->   =>   ?
(  )  [  ]  {  }
#[                  domain marker (§11.5): # must be directly attached to [
```

The lexer **MUST** reject tokens that are not in the list, with a helpful message:

| Found | Code | Message / hint |
|---|---|---|
| `+` `*` `/` `%` alone | `E0102` | plain operators do not exist; use `+%`, `+|`, `+?`, or `+~`. Reported by the checker, not the lexer, so the message names the type; the code remains `E0102` |
| `-` alone (not a negative literal, §2.5) | `E0102` | same |
| `!` alone | `E0103` | use `not` |
| `&&`, `||` | `E0104` | use `and`, `or` |
| the exact sequence `^[blueprint]` | `E0105` | old form; hint `^[blueprint] is the old spelling of #[blueprint], which is not available yet; write surface as a top-level item` |
| `/*` | `E0106` | block comments do not exist; use `//` |
| `&^` (`&` immediately followed by `^`) | `E0107` | AND-NOT does not exist; write `a & ~b` |
| `xor` (anywhere) | `E0108` | `xor` is removed; XOR is written `^` |
| `#` not immediately followed by `[` | `E0101` | `#` is valid only as `#[domain]` |

**`E0102` hint by operation type.** The hint mentions only the forms valid for the operation's type; if there are none, no hint
(as in D-105 (6)). The message does not change.

- `+` `-` `*` with both operands of the same integer type `uN` or `iN`: three-line typed text, unchanged. For
  `usize`, the saturation line is not written while `usize` saturation is not yet available (§6.2):

  ```text
  src/main.gex:2:14: error[E0102]: Gear-X has no plain '+': choose what happens when a + b does not fit in usize
      hint: want the exact sum or an error?     write a +? b   (checked)
            want it to wrap around from 0?      write a +% b   (wrap)
  ```

  The form and label columns remain aligned according to the longest question in the lines that are written.
- `/` `%` with one integer type, including `usize`: single-form text, unchanged.
- Both operands of the same float type: `plain '+' operator is not allowed`, hint `use '+~' (IEEE arithmetic)` (likewise `-` `*` `/` with
  `-~` `*~` `/~`). `%` on floats has no hint: floating-point remainder does not exist yet (§6.3).
- Both operands of another single type (`bool`, enum, struct, union, array, and so on): the same message, with no hint.
- Operands of different types, or unknown type: old text, unchanged (`use '+%', '+|', '+?', or '+~'`; `/` `use '/?' or '/~'`;
  `%` `use '%?'`).
- `-x` (plain unary minus): `plain '-' operator is not allowed`, hint by operand type: signed integer
  `use '-?' (checked) or '-%' (wrap)`; unsigned integer and `usize` `use '-%' (wrap)`; float and other types no hint; unknown
  type `use '-?' (checked) or '-%' (wrap)`. (`-|` and `-~` are not unary operators, §6.7.)

The `E0201` hint for compound assignment (`x += 1`) is reported by the parser before the type is known and does not change.

`^` is always a binary operator token; the lexer does not guess its position and is not whitespace-sensitive. The only exception is the exact character sequence
`^[blueprint]` (`E0105`). `^` in prefix position (`^x`) is rejected by the parser (`E0232`, §6.4).

## 2.5 Literals

**Integer**

- Decimal `123`, hexadecimal `0xFF`, binary `0b1010`. The `_` separator may appear **exactly once**, between two digits: `1_000`
  is valid; `1_`, `1__0`, `0x_F`, `0xF_`, `0b_1` = `E0101`. (`_1` is not a numeric literal: per §2.1 it is a valid identifier, and
  an unknown name is reported as `E0307`.) Prefixes are lowercase only, `0x` and `0b` (hexadecimal digits may be uppercase or
  lowercase); `0XFF` and `0B1` = `E0101`. Decimal literals must not start with zero except `0` itself (`007`, `0_7` =
  `E0101`; there is no octal).
- Literals are **untyped** until they receive a type from context (§6.8). Their value **MUST** fit in that type (`E0410`).
  For `usize`, "fit" means fit in 32 bits, `[0, 4294967295]`, because `usize` may be 32 or 64 bits (§7, D-105). The message is
  `literal value '4294967296' does not fit in usize (range [0, 4294967295])` with hint
  `usize may have only 32 bits on the target; use u64 for larger values`.
  That hint is only for literals that fit in `u64`, `[4294967296, 18446744073709551615]`. Negative literals and literals above
  `18446744073709551615` get the same range message without a hint, like `u8` through `u64`:
  `literal value '-1' does not fit in usize (range [0, 4294967295])`.
  For `f32` and `f64` (§6.8), integer literals are rounded to that type like float literals (round-to-nearest-even), whatever
  their length: `const g: f64 = 18446744073709551616;` has value 2^64, and `const i: f32 = 16777217;` has value 16777216. A literal that
  after rounding becomes infinity = `E0410` with the float literal message:
  `literal value '340282366920938463463374607431768211456' does not fit in f32 (its magnitude is above the largest finite f32)`.
- **Negative literals:** a `-` token immediately attached (without whitespace) to a numeric literal, at the start position of an expression
  or after an operator/punctuation, forms a negative literal: `-5`, `-0x10`, `-1.5`. Other than this form, a lone `-` is `E0102`.

**Float**

- `digit+ "." digit+ [ ("e"|"E") ["+"|"-"] digit+ ]`, examples `1.5`, `0.25`, `6.02e23`. The dot and digits on both sides are required.
- There are no `NaN` or `inf` literals.
- The value is rounded to the type from context (round-to-nearest-even) and **MUST** fit (`E0410`, D-105): a literal that after rounding
  becomes infinity is rejected (`literal value '1.0e39' does not fit in f32 (its magnitude is above the largest finite f32)`), and so is
  a nonzero literal that becomes zero (`literal value '1.0e-50' does not fit in f32 (it would round to zero)`). Normal rounding is valid:
  `0.1`, and nonzero subnormal values. Literals written as zero (`0.0`, `-0.0`) are valid. This rule applies in all positions, including `immune`.
- The value after rounding directly to the type is the **only** literal value: used for `E0410`, for `immune` values, and in the
  program. Literals are never rounded twice (for example to `f64` and then to `f32`): `const a: f32 = 1.00000005960464477550;` has value
  1.00000011920928955078125, not 1.0; `340282356779733661637539395458142568447.0` as `f32` is the largest finite `f32`;
  its midpoint `340282356779733661637539395458142568448.0` rounds to even, becomes infinity, and is rejected (`E0410`).

**Bool**: `true`, `false`.

**Character**: `'a'`, of type `u8`, ASCII only. Escapes: `\n \t \r \0 \\ \' \"` and `\xHH` (`HH` ≤ `7F`).

**String**: `"..."`, UTF-8 contents, same escapes as character plus full `\xHH` (`00`–`FF`).
The type of a string literal is determined by context (§8.4): `[]u8` or `[N]u8` with `N` equal to the exact number of bytes.
Its contents are stored in static read-only memory.
A bad escape is one `E0101` per escape. In a string literal its position is the `\` of that escape, so two bad escapes in one string
are reported at two positions. The message is `invalid escape sequence '\q'` for a printable character, or `invalid escape sequence: '\' followed by '\u200e'`
for a non-printable character, with no hint. `\x` not followed by two hexadecimal digits is `invalid hex escape in string literal` with hint
`write \x and two hex digits, \x00 to \xFF`, and the character after `\x` remains part of the string. In character literals all errors are reported at the start of the literal.
A bad escape in a string has no hint, unlike in character literals; noted for v0.0.3 (RV-v0.0.2-25).

## 2.6 Comments

- Only `//` to end of line.
- No block comments and no nested comments.

## 2.7 Separators

- Statements and declarations end with `;` except those ending with a block `{ }` (functions, `type`, `if`, `match`, loops, `test`).
- Newlines have no meaning. There is no automatic `;` insertion.
- Lists (fields, variants, arguments, array elements) are separated by `,`. A trailing comma is allowed.
