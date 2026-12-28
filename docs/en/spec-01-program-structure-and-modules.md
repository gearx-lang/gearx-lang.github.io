# 1. Program Structure and Modules

- One **project** = one folder containing `rotor.toml` (§12.3).
- Source code lives in `src/`. One `.gex` file **directly** in `src/` = one **module**. Its name (without `.gex`) is the module name:
  `src/uart.gex` → module `uart`.
- **Nested modules do not exist yet (design debt, D-046; RFC-005).** A `.gex` file in a subfolder of `src/`, however deep, is `E0309`: nested modules
  are not yet supported and are planned for v0.0.3, with the hint `put the file directly in src/`. The module path design is decided by an RFC in v0.0.3 and must not be implemented
  before that. Files that are not `.gex` in subfolders are ignored.
- **A module file name MUST be an identifier**: the file name without `.gex` matches `[A-Za-z_][A-Za-z0-9_]*` (§2.1),
  is not `_` alone, not an active keyword (§2.2), full reserved word (§2.3), nor `xor`, **not `std`** (provided by the compiler), and **not a name in
  the built-in name table of §5.1** (including `trunc` and every `uN`; D-099). `new_module.gex` is valid; `new-module.gex`, `my mod.gex`, `1x.gex`, `a.b.gex`, `if.gex`,
  `std.gex`, `ArithE.gex`, `trunc.gex`, and `u8.gex` are not. The hint for `std`: `std is provided by the compiler; choose another file name`; for a built-in name:
  `"<name>" is a built-in name; choose another file name`, with the file name in place of `<name>`. Each `.gex` file directly in `src/` that violates this is one `E0308`,
  reported before the file is read; all offenders are reported in name order, then the build stops. File names are displayed with
  escapes if they contain non-printable characters.
- `use uart;` makes the name `uart` available. Items are used as `uart.put(...)`.
  - No wildcard (`use uart.*`).
  - No aliases. Two `use` statements with the same last segment in one file = error.
  - `use` may only appear at the top of the file, before other declarations.
- Only `pub` items can be used from other modules (§4).
- **Import cycles are forbidden** (A uses B, B uses A, directly or indirectly).
- Declaration order within a file is **free**. Functions may be called before they are defined.
- Modules `std` and `std.testing` are provided by the compiler (§12.1) and must still be `use`d explicitly.
- A reference to a module that is not `use`d = `E0307`. One missing `use` is reported once per file (§16).
- All `.gex` files in `src/` are compiled, including those not `use`d; errors in unused modules are still reported.
- Built-in language names always available without `use`: primitive types (§3.1), `ArithE`, `IndexE` (§11.2),
  and built-in functions `widen`, `narrow`, `wrap`, `bitcast`, `len`. The complete list is one table in §5.1.
