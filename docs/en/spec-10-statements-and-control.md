# 10. Statements and Control

## 10.1 Assignment

- `place = expr;` with the root place being a local `var` or a `lend mut` parameter.
- A place is a name, a field chain (`p.x`, `p.a.b`), or a proven array element (§8.2). A whole struct is also a place: `p = T { ... };` and `p = q;` are valid. A field of a temporary value (`f().x`) is not a place for assignment.
- A root that is `const`, a plain (copy) parameter, or `immune` = `E0502`. A root that is a `lend` parameter = `E0551`. A private field from another module = `E0305`.
- There is no compound assignment (`+=` and the like).
- **Order:** the target place, including the index and field chain, is evaluated first, then the right-hand side (read order §6.11). `a[i] = f(lend mut i)` writes the element with `i` before `f` runs. The §9 extension RFC scheduled before slices (v0.0.3) may replace this rule with rejection.

## 10.2 Expression statements

- Only function calls may be expression statements.
- The result **MUST** be `void` (`E0525`). Discarding a return value = error.
- A `T ? E` result **MUST** be handled (§11.4) (`E0602`).

## 10.3 `if` (statement)

```gex
if a < b {
    ...
} else if a == b {
    ...
} else {
    ...
}
```

The condition **MUST** be `bool`.

## 10.4 `if` (expression)

```gex
const m = if a < b { a } else { b };
```

- `else` is required (`E0231`).
- Each branch contains **exactly one expression** without `;`. There are no statements inside it.
  Longer logic is written with an `if` statement and `var`.
- The types of both branches are identical, or one of them is `never`.

## 10.5 Loop

```gex
loop { ... }                         // endless; exits via break/return
while cond { ... }
for x in arr { ... }                 // x = copy of each element; arr: [N]T or []T
for i: u32 in 0..10 { ... }          // 0, 1, ..., 9
for _: u8 in 0..8 { ... }            // iteration count; type from the bound context or annotation
outer: loop { ... }                  // label
```

- Range `a..b`: the end bound is exclusive. If `a ≥ b`, the loop does not run. The types of `a` and `b` are identical
  and **MUST** be integer. The loop variable is `const` in each iteration.
- The type of a range loop variable is its annotated type. Without an annotation, its type is the type of the bound that is not a numeric literal,
  and the other bound follows that type. If both bounds are literals and there is no annotation, there is no type (`E0403`).
- `break` and `continue` inside a loop that is **nested** in another loop (within the same function) **MUST** use a label (`E0560`),
  and the target loop **MUST** be labeled. In a loop that is not nested, the label is optional.
- `break` or `continue` outside a loop = `E0560`.

## 10.6 `match`

```gex
match mode {
    Auto => run_auto(),
    Manual => {
        stop();
        log();
    },
}

match cmd {
    Set(s) => apply(s),
    Target(t) => set_target(t),
    Status => report(),
}
```

- Subject: an enum, union, error value, or `T ? E` result (§11.4).
- **Exhaustive:** every variant **MUST** appear exactly once (`E0610`, `E0611`).
- **There is no wildcard arm** (`_ => ...`) (`E0612`). A new variant in a type must force every `match` to be updated.
- `_` is only allowed as a discarded binding: `Set(_) =>`.
- **Names in arms** (enum and union) are always variant names of the subject type, written without the type name (`Auto =>`, not `Mode.Auto =>`, which = `E0201`). That name **never** becomes a new binding and never captures other cases. A name that is not a variant of the subject type = `E0425`, also when written in lowercase (`other =>`), misspelled (`Manul =>`), or identical to a binding, type, or function visible in scope.
- **Arms for a `T ? E` result.** A result is matched like a type with two variants, `ok` and `err`. Any other arm (`Foo =>`, `Foo(z) =>`, `Bar { k: w } =>`, `Ok(v) =>`, `Err(e) =>`) = `E0425` with the hint
  `a result is matched with ok(v) and err(e)`; `_ =>` remains `E0612`.
  `ok` and `err` are not keywords: the parser reads the arm `ok(v)` like an ordinary variant, and the checker decides from the subject type.
  Outside arms, both are ordinary names. Therefore an enum, union, or error set variant named `ok` or `err` = `E0423` (§4.3, §4.4, §11.1).
  Arm bindings follow the shadowing rules: `err(err) =>` when `err` already exists in an outer scope = `E0503`. The binding forms of `ok` and `err`
  follow the `E0613` rule below: both carry data, so `ok =>`, `err =>`, and the brace form (`ok { x: y } =>`) = `E0613`.
- **One error per `match` statement** (§16): one `match` reports at most one `E0425`, for the first wrong arm in source order;
  subsequent wrong arms and `E0610` are not reported with it. This applies to enums, unions, errors, and results. The contents of an arm block have
  their own limit.
- **Binding count matches the variant** (`E0613`), in both directions: a variant without data is written without parentheses (`Auto(x) =>` and `Auto(_) =>` = `E0613`); a variant that carries data must be bound or discarded explicitly (`Set =>` = `E0613`, write `Set(s) =>` or `Set(_) =>`), consistent with `ok(_)`/`err(_)` (§11.4).
- **Copy (union, RFC-011):** the `match` subject is evaluated exactly once and **copied** before an arm is chosen. A payload binding (`Set(v)`) is a copy of that copy of the subject, not a reference. Assignment to a binding = `E0502`. Changing the subject variable inside an arm (`c = Cmd.Set(2);`) does not change the binding: the binding keeps the old value. A reference form for large payloads does not exist yet.
- **Error variants with data.** The pattern is written `Varian { field: name }` or `Varian { field: _ }`, one form only:
  ```gex
  match e {
      NotFound { id: x } => use_id(x),
      TooLarge { need: n, max: _ } => report(n),
      BadTotal => fallback(),
  }
  ```
  - The shorthand form `NotFound { id }` = `E0201` with the hint `write id: x or id: _`. This is consistent with struct literals, which also have no shorthand form.
  - All fields are required exactly once; unused fields are written `_`. Order is free, like struct literals. A missing, duplicate, or unknown field = `E0430`.
  - The binding form matches the variant (`E0613`): a variant with data without braces (`NotFound =>`), the positional form (`NotFound(x) =>`, hint `write NotFound { id: x }`), and a variant without data with braces (`BadTotal { } =>`) are all `E0613`.
  - Field bindings are a copy of the copy of the subject, the same as unions. Assignment to a binding = `E0502`.
- **Pattern contents are only a binding name or `_`** (enum, union, error, `ok`, `err`). Patterns with literal values (`Set(5) =>`, `NotFound { id: 5 } =>`) do not exist in v0.1: `E0201`, with the hint `a pattern holds a name or _; compare the value with if inside the arm`.
- Two bindings with the same name in one pattern, or a binding with the same name as one in an outer scope, = `E0503`.
- **Match-statement:** each arm is a block `{ ... }`, or a function call that acts as an expression statement
  (§10.2): a result other than `void` = `E0525`, an unhandled `T ? E` result = `E0602`.
- **Match-expression** (`const x = match ...`): each arm is one expression, or a block that never reaches its
  end. That block has type `never`: every path through it ends with `return`, `break`, `continue`, `panic`, or an endless
  loop. A block that can reach its end = `E0412`. All arms have identical types or `never`.

## 10.7 `panic`

```gex
panic(0x21);
```

- The argument is `u32`. `panic` is a statement; it ends the flow. For an expression position that requires `never` (for example
  the `else` branch of an `if` expression), call a function `-> never`.
- The program stops immediately. **No other code is executed.**
- The v0.1 hosted runtime prints to stderr `panic: 0x00000021 at src/main.gex:12:5`, then exits with code **101**.
- The panic code is printed as `0x` followed by exactly 8 lowercase hexadecimal digits: `panic: 0x0000002a at src/main.gex:12:5`.
