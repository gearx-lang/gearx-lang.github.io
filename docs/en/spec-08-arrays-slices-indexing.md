# 8. Arrays, Slices, and Indexing

## 8.1 Arrays

- `[N]T` is an ordinary value: it is copied when assigned or passed without `lend`. The copy cost is visible from its type.
- `len(a)` → `usize`.
- Elements **MUST NOT** be `void` or `never`, wherever the array type is written (parameter, binding, return type, nested array): `E0426` at the `[` of the innermost
  array whose element is `void` or `never` (§3.1). In a struct field, `E0424` (array in field) takes precedence.

## 8.2 Indexing

`a[i]` with `a: [N]T` or `a: []T`. The type of `i` **MUST** be unsigned (`uN` or `usize`) (`E0540`).

| Condition | Form | Result type |
|---|---|---|
| `a: [N]T` and `i` a constant literal < N | `a[i]` | `T` |
| `a: [N]T` and the type of `i` is `uK` with 2^K ≤ N | `a[i]` | `T` |
| Otherwise (including all slices) | `a[i]?`, `a[i]?(S)`, or `match` subject | `T ? IndexE` |

`a[i]` without `?` outside the first two conditions = `E0541`. The condition 2^K ≤ N is computed exactly for each width; for `u64` (2^64) the condition is never
satisfied, so `a[i]` with `i: u64` always needs `?`.

**Index of type `never`** (§3.3; Q-091, D-128): the index never produces a value, so the bounds check is never executed. `a[i]`
has type `T` without `?`, for arrays and slices, also as an assignment target (`a[i] = v;`); `a[i]?` = `E0601`, like an index proven safe.

Assignment to an element: `a[i] = v;` (condition proven) or `a[i]? = v;` (checked; error propagated).
`a` **MUST** be a local `var` or a `lend mut` parameter (`E0502`). A slice cannot be assigned to.

## 8.3 Slices

Creation:

| Form | Result type |
|---|---|
| `a[..]` | `[]T`, always valid |
| `a[i..j]`, `a[i..]`, `a[..j]` | `[]T ? IndexE` (checks `i ≤ j ≤ len(a)`), `?`/`?(S)` required |
| String literal with `[]u8` context | static `[]u8` |

Bounds of type `never` (§3.3; Q-091, D-128): `a[i..j]`, `a[i..]`, and `a[..j]` with either bound of type `never` have type `[]T` without `?`,
because the check is never executed; `?` after it = `E0601`.

A slice is a read-only view. So that it never points to memory that is already dead, its use is restricted:

- `[]T` **may only** appear as: parameter type, local `const` type, and source of `for ... in` (`E0530`).
- `[]T` **MUST NOT** be: a `var` type, return type, struct/union/error field, array element, `immune` type.
- A local slice `const` created from a local array **MUST** be declared in the same block as that array
  or in a deeper block (`E0531`). A slice from a slice parameter and from a string literal is not restricted.
  Note: in v0.1 a slice from an array in an inner block can only reach an outer block through a slice `var`, which is already rejected
  by `E0530`. `E0531` is kept for forms that do not exist yet in v0.1, such as a block as an expression.
- A slice is passed to a `[]T` parameter **without** `lend`. A slice is already a view.
- Slice elements **MUST NOT** be `void` or `never`: `E0426` at the `[` of the slice (§3.1).

## 8.4 Strings

- String literal with `[]u8` context → static slice.
- With `[N]u8` context → array; `N` must equal the number of bytes (`E0431`).
- There is no special string type and no automatic zero terminator.
