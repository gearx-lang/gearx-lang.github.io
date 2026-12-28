# 16. Diagnostics

- Every error in the program is reported exactly once, with one error code. Diagnostics that are only a consequence of
  another error are not printed.
- **Nesting depth limit: 128** (`E0233`; RFC-005). Depth at a point is the number of `{ }` blocks, `( )` parentheses, `[ ]` brackets, and prefix operators
  `not`, `-`, `~` nested inside one another at that point; the body of a function or test is level 1. A construct that exceeds 128 is one `E0233` at the first point
  that exceeds it, with no follow-on diagnostics; the syntax stage for that file stops. `else if` chains and flat chains of binary operators do not increase depth.
- The compiler works in sequential stages: (0) **module file names and locations** (`E0308`, `E0309`, §1; before a single file is read; all offenders are reported
  in path order, then the build stops), (1) lexical, (2) syntax, (3) **modules and top-level names** (`use`, import cycles,
  duplicates and visibility: `E0303`–`E0306`; `E0301` and `E0302` are retired by RFC-014), (4) **names inside expressions, types, and semantic rules** (one stage, including
  `E0307`, `E0312`, struct codes `E0421`–`E0424` and `E0432`, declaration codes `E0426` and `E0427`, and `E0305` for private fields), then (5) entry point (§11.6). The first stage that finds an error is the last stage that runs. Example:
  `use nope;` (`E0303`, stage 3) and `immune X: u8 = 256;` (`E0410`, stage 4) in the same file produce only
  `E0303`. Within stage 4, every statement has its own limit (next bullet) and a missing `use` is reported once per
  file.
- Within one top-level item, at most one syntax error is reported. Within one statement, at most
  one type or semantic error is reported; statements inside a block of a statement have their own limit.
- An expression whose error has already been reported causes no further error at the place where it is used.
- A module that is used without `use` is reported once per file, at the first reference.
- As a result, two separate errors in the same statement or item are reported only after the
  first is fixed.
- **Warnings.** Besides errors, rotor writes warnings of the form `warning[Wxxxx]` (currently only `W0701` and `W0702` for `cflags`,
  §12.3). Warnings do not stop the build, do not change the exit code, and are not errors under the rule "every error is reported exactly one
  time". The format is the same as for errors, with the word `warning`.
