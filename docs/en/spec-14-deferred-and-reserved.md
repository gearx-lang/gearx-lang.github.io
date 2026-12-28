# 14. Deferred and Reserved

| Feature | Status | Notes |
|---|---|---|
| `#[blueprint]` and full blueprint (`pg`, `layout`, `map`, `mmio`) | blueprint RFC (v0.0.6), then v0.2+ | All `#[blueprint]` rejected with `E0290` in v0.1; `surface` is a top-level item (§11.5). Contextual memory words inside `#[blueprint]` (§2.3). Blueprint is where memory management is implemented (project identity document §3) |
| `collect` | Deferred | The representation of an empty error slot has not been decided |
| Ownership checker and memory ownership model | Not planned | Gear-X has no built-in memory model (project identity document §3). Additional checks enter only through an RFC approved by the owner |
| `lend` as a return value | Deferred | Needs an RFC approved by the owner: `lend` is a parameter access rule (§9), not a memory lifetime controller |
| The words `ownership`, `own`, `linear`, `copy`, `move` | Freed | Ordinary names; not a memory model. Future memory model keywords MUST be contextual inside `#[blueprint]` (§2.3) |
| `?[cleanup]` | Deferred | Needs linear types; the meaning of `linear` has not been decided, so its schedule is not yet certain |
| `sail` / `anchor` / `row` / `cancel` (async) | Deferred | Fully reserved (§2.3); the async direction has not been decided (could be a third-party package) |
| Domains `#[cpu]`, `#[os]` | v0.2+ | One sigil `#[...]` for all domains; `@` is not used. Rejected with `E0290`. `asm` is contextual inside `#[cpu]`. The `gpu` domain is removed from the plan |
| Generics, `Opt(T)` | v0.2+ | In v0.1, write your own union |
| `budget`, `range` type, `secret`, `declassify` | v0.2+ | Fully reserved (§2.3) |
| `acute` | Deferred | No definition yet |
| FFI to external languages, `printf` | v0.2+ | `printf` only through blueprint, if allowed later |
| Third-party libraries with their own blueprint (rules T1–T6) | v0.2+ | |
| `rotor expand` | v0.2+ | For `sail` |
| Guaranteed struct memory layout | v0.2+ | Through `layout` |
| `align(N)` on structs | v0.0.3 | Syntax recognized since v0.0.2 and rejected with `E0290`; implementation via target alignment attributes. The compiler never reorders fields; `packed` only in blueprint |
| Arrays in struct fields, union variants, `immune` types, and error payloads | v0.0.3 | Rejected with `E0424` in v0.0.2 |
| Referencing a union payload in `match` (e.g. `match lend c`) | v0.0.3 | Not yet; arm bindings are copies, also for error payloads |
| Error values as full values (fields, return `-> E`, `const`/`var`, `immune`) | Via RFC | Rejected with `E0427` in v0.1 |
| Patterns with literal values (`Set(5) =>`, `NotFound { id: 5 } =>`) | Via RFC | `E0201` with hint |
| `Inject` for error sets; `surface` targets with payload; printing payloads in `main` output | Via RFC | `E0313`, `E0632`, names only |
| `Obey` blocks | v0.0.6 (blueprint RFC) | Direction in D-074; `Obey` reserved (§2.3). Methods via `Inject` arrive with RFC-007 (§4.7) |
