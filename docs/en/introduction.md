# Introduction

> [!WARNING]
> **Gear-X is early pre-alpha software.** The language, compiler (`rotor`), and standard library will change a lot, with no backward compatibility before 1.0. Ownership and memory checks still have known gaps, cryptography and TLS are unaudited, and security hardening and performance are not yet mature. Do not use Gear-X in production or for security-critical systems yet.

[!HELP] Find an issue? [Help us on GitHub](https://github.com).

**Gear-X is a general-purpose systems programming language designed to be auditable.** There is no hidden allocator: the cost, failure, allocation, and behavior of a program must be readable from the source and listable by tools.

## Explicit by Design

- **Arithmetic.** There is no plain `+` for integers; choose `+%` (wrap), `+|` (saturating), or `+?` (checked). Other operators follow the same pattern.
- **Conversions.** There are no implicit conversions. Integers convert with `widen`, `narrow`, `wrap`, or `bitcast`.
- **Errors.** A function that can fail states it in its return type (`T ? E`). Errors are handled or propagated with `?`; `match` arms must be exhaustive.
- **Visibility and mutation.** Items and fields are private by default; `pub` exposes them. `var` bindings can be reassigned, `const` cannot. Methods with a `lend mut` receiver must be called with the `mut` prefix.
- **Composite types.** `struct`, `enum`, and `union` with explicit fields; methods are grouped in `Inject: Type { ... }` blocks.
- **Control flow.** `if`/`else`, `loop`, `while`, `for`, `match`, labels, `break`, `continue`, `return`, and `panic`.
- **Constants.** `const` and `var` for local bindings, and `immune` for top-level constants computed at compile time.

## Memory Model and Safety

Gear-X has no default memory model. There is no GC, automatic reference counting, hidden global allocator, or built-in ownership checker. In the v0.1 spec, `fn` code uses only the stack and static storage, and business code is not given access to global memory. Programmer-managed memory is designed as an explicit blueprint policy; this feature is not yet available in the v0.0.2 compiler.

`lend` and `lend mut` are parameter access rules, not ownership or references that can be stored:

- `x: T` — the value is copied.
- `x: lend T` — read access for the duration of the call.
- `x: lend mut T` — write access for the duration of the call.

Parameter references end when the function returns: `lend` must not appear in fields, local bindings, or return types (`E0555`). The compiler checks mode matching and place overlap within one call (`E0550`–`E0554`), not object lifetimes.

Compiler guarantee: in `fn` code, overflow, conversion, indexing, and errors do not happen unless written. Gear-X does not promise memory safety in the style of languages with a built-in ownership checker; the limits of the claim are stated in the specification.

## Documentation Scope

This site documents the `rotor` v0.0.2 compiler; the complete language specification is available in the repository (`docs/spec/spec.md`) as a v0.1 draft. Features not yet available in the v0.0.2 compiler must not be assumed to exist merely because the specification mentions them.

- **Getting Started** — [Installation](install.md) to set up the compiler, then [Hello World](hello-world.md) to create your first project.
- **Gear-X Learning Guide** — a step-by-step guide from the first project through `struct`, parameter references (`lend`), methods (`Inject`), and `enum`.
- **Language Fundamentals** — details on data types, literals, operators, conversions, control flow, errors, and standard output.
- **Struct, References (lend), Methods (Inject), and Enum** — details on composite types, value ownership, references, methods, and `enum`.
- **[Diagnostics & Support Guide](diagnostics-and-support-guide.md)** — how to read error messages and the available support.
