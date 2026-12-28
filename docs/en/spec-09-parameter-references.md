# 9. Parameter References (lend)

v0.1 supports references **only as parameters**. Since references cannot escape a call,
their checking is local to each call site.

| Parameter | Meaning |
|---|---|
| `x: T` | Value is copied |
| `x: lend T` | Read reference. Cannot be modified through `x` (`E0551`) |
| `x: lend mut T` | Write reference. Changes are visible to the caller |

Rules at the call site:

1. The mode **MUST** be written and match the parameter (`E0552`): `f(lend a)`, `f(lend mut b)`, `f(c)`.
2. A `lend`/`lend mut` argument **MUST** be a *place*: variable, parameter, field chain (`a.b.c`), or proven index (`a[2]`). Not a temporary expression (`E0553`).
3. The root of a place for `lend mut` **MUST** be a local `var` or a `lend mut` parameter (`E0550`).
4. **Exclusive:** a place passed to `lend mut` **MUST NOT** be the same as or overlap (one is a prefix of the other)
   with another place passed to `lend` or `lend mut` in the same call (`E0554`).
   `f(lend mut a, lend a.x)` is rejected. `f(lend mut a, a.x)` is accepted, because `a.x` is copied before the call.
   Different fields do not overlap: `f(lend mut p.x, lend p.y)` is accepted; `f(lend mut p.a, lend p.a.b)` is rejected (`E0554`).
   Indices inside a place: two literal indices are the same if their **values** are the same (`a[0]` and `a[0x0]` overlap). A non-literal index is considered able to
   have any value, so it overlaps with any index at the same step: `f(lend mut a[0], lend a[i])`, `f(lend mut a[i], lend a[j])`, and
   `mut a[0].f(lend a[i])` are rejected. Indices in different arrays do not overlap: `f(lend mut a[0], lend b[i])` is accepted. The place text in the `E0554` message
   writes literal indices as in the source and other indices as `[]`: `exclusive borrow violation: 'a.[]' overlaps with 'a.[0]' in the same call`.
5. A `lend` parameter may be forwarded: `g(lend p)` for `p: lend T` or `p: lend mut T`; `g(lend mut p)` only for `p: lend mut T`.

Prohibition: `lend` **MUST NOT** appear in a return type, field, local binding, or array element (`E0555`).

Access through a `lend` parameter: directly, `p.field`, `p[i]`. There is no `.*` in the business layer.

The receiver of an `Inject` function (§4.7) is the first reference argument: `o.f()` = `f(lend o)`, `mut o.f()` = `f(lend mut o)`. Rules 1 through 5 apply with the same codes.

**Evaluation order of referenced places.** The places of `lend`/`lend mut` arguments, including the receiver, are evaluated in full (indices and field chains) in their turn in argument order (§6.11). The address referenced does not change even if later arguments change a variable used in its index: `f(lend a[i], g(lend mut i))` references `a[i]` with `i` before `g` runs.
