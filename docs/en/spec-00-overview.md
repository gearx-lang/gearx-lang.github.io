# Gear-X Specification v0.1 (business layer)

Status: **v0.1.0-draft**. This document is the **source of truth** for the `rotor` v0.1 compiler.
What is not written here **does not exist** in v0.1. Ambiguities are not guessed.

## Purpose and Domain

Gear-X is a general-purpose low-level systems language with a with-no-magic rule: the cost and behavior of a program must be readable from
the source. It is used wherever C, Zig, and Rust are used: firmware and bare-metal, kernels and OSes, servers and networking, CLI and tooling.
Hosted (with an OS) and bare-metal (without an OS) are both first-class targets; Linux x86_64 is only the first certification target, not a limit
of the language. Gear-X is not a DSL and not a firmware-specific language. Memory is not managed by a built-in model: the programmer manages it
through blueprints (arena, pool, region, or another strategy). The v0.1 specification covers only the business layer (`fn`); blueprints do not exist yet (`surface` is an ordinary item,
not part of a blueprint, §11.5). Rules that only make sense for one domain become project-selected profiles, not language rules. The full identity is explained in the project identity document.

**v0.1 safety guarantee.** Business-layer code (`fn`) is safe by the compiler in the sense that: overflow, conversion, indexing, and errors do not happen without
being written (§6, §7, §8, §11), and behavior does not depend on the build mode as long as the program does not exceed the environment's resources
(for example, stack). The compiler can guarantee this because v0.1 **has no heap and no memory management**: all values live
on the stack or in static storage, and `lend` is only a parameter access rule (§9), not ownership. Programmer-managed memory
(blueprints) does not exist yet in v0.1; when it does, it is trusted, not proven by the compiler (two-tier guarantee, D-005). Gear-X does not promise memory safety like Rust and does not use an ownership checker as its memory model.

Notation: `MUST` / `MUST NOT` = rules checked by the compiler. Every violation has an error code, and every error
is reported exactly once (§16).

---

## Contents

- [1. Program Structure and Modules](spec-01-program-structure-and-modules.md)
- [2. Lexical](spec-02-lexical.md)
- [3. Types](spec-03-types.md)
- [4. Declarations](spec-04-declarations.md)
- [5. Bindings and Visibility](spec-05-bindings-and-visibility.md)
- [6. Expressions and Operators](spec-06-expressions-and-operators.md)
- [7. Conversions](spec-07-conversions.md)
- [8. Arrays, Slices, and Indexing](spec-08-arrays-slices-indexing.md)
- [9. Parameter References (lend)](spec-09-parameter-references.md)
- [10. Statements and Control](spec-10-statements-and-control.md)
- [11. Error Handling](spec-11-error-handling.md)
- [12. Standard Library, Testing, rotor.toml, and CLI](spec-12-stdlib-testing-rotor-toml-cli.md)
- [13. Grammar (EBNF)](spec-13-grammar.md)
- [14. Deferred and Reserved](spec-14-deferred-and-reserved.md)
- [15. Complete Examples](spec-15-complete-examples.md)
- [16. Diagnostics](spec-16-diagnostics.md)
