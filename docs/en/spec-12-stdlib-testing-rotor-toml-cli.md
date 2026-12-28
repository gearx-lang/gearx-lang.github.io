# 12. Standard Library, Testing, `rotor.toml`, and CLI

## 12.1 `std` (`use std;`)

| Function | Meaning |
|---|---|
| `std.print(s: []u8) -> void ? IoE` | Write to stdout, as-is |
| `std.eprint(s: []u8) -> void ? IoE` | Write to stderr |
| `std.print_int(v: i64) -> void ? IoE` | Decimal, for example `-42` |
| `std.print_uint(v: u64) -> void ? IoE` | Decimal |
| `std.print_float(v: f64, decimals: u4) -> void ? IoE` | `decimals` 0–15, bounded by type `u4`. `NaN` is printed as `nan`, infinity as `inf` / `-inf` |
| `std.print_bool(v: bool) -> void ? IoE` | `true` / `false` |
| `pub type IoE error { WriteFailed }` | |

- There is no automatic newline and no format string. There is no `printf`.
- For `i32`: `std.print_int(widen(x))?`.

## 12.2 Tests (`use std.testing;`)

```gex
use std.testing;

test "add wraps at max" {
    const x: u8 = 255;
    testing.expect(x +% 1 == 0)?;
}
```

- `testing.expect(cond: bool) -> void ? TestE`, with `pub type TestE error { Failed }`.
- `test "name" { ... }` blocks exist only at top-level. Their body behaves like a function `-> void ? testing.TestE`.
- Test names **MUST** be unique within a module (`E0311`).
- `rotor test` runs **each test in a separate process**, so that a `panic` in one test does not stop the others.
- Output format (required exactly, sorted by module then name):

  ```text
  ok   main: add wraps at max
  FAIL main: divide by zero (testing.TestE.Failed)
  FAIL math: overflow check (panic 0x00000021)

  2 passed, 1 failed
  ```

- Exit code of `rotor test`: 0 if all pass, 1 if any fail.

## 12.3 `rotor.toml`

A very small subset of TOML: `[section]`, `key = "string"`, and `#` comments. There are no other types.

```toml
[package]
name = "hello"
version = "0.1.0"

[build]
entry = "src/main.gex"
cc = "cc"
cflags = "-O2"
out = "build"
```

- **All keys above are required** (`E0701`). No default values are guessed.
- An unknown key or section = `E0702`.
- `cflags` may be an empty string. Rotor splits it on spaces and passes each part as-is as an argument to `cc`, without a shell. The language guarantee that
  the meaning of the program does not depend on the build mode holds for ordinary optimization and debug flags: `-O0`, `-O1`, `-O2`, `-O3`, `-Os`, and `-g`. Other flags can
  change the meaning of the program (for example `-ffast-math` or `-D`). Rotor does not reject any flag, but warns for
  flags in the table below.
- **`cflags` warnings.** Just before invoking the system compiler, that is, only for programs without errors, rotor reads the tokens of `cflags` (the same splitting
  as for `cc` arguments) and writes one warning to stderr for each token in the table, in order of first occurrence; the same token text
  only once. The exit code, stdout, the generated target code, and the `cc` arguments do not change; the build still runs, and `E0706` is printed after the warnings
  if the system compiler rejects the generated target code. Its form (the token is quoted like `cflags = %q` in `E0706`):

  ```text
  rotor.toml: warning[W0701]: cflags has "-ffast-math", which can change floating-point results
      hint: rotor passes cflags to the system compiler as they are; the language guarantees hold only with -O0, -O1, -O2, -O3, -Os and -g
  ```

  The hint is the same for all warnings. Case is significant; `…` means a prefix, otherwise the token must match exactly. At most one warning per
  token; `W0701` is checked first. Tokens that cancel a previous token (`-ffast-math -fno-fast-math`) do not remove the warning, and
  rotor does not recognize the kind of system compiler.

  | Code | Token | Reason in the message (`which ...`) |
  |---|---|---|
  | `W0701` | `-ffast-math`, `--fast-math`, `-Ofast`, `-funsafe-math-optimizations`, `-ffinite-math-only`, `-ffp-model=fast`, `-ffp-model=aggressive`, `-fassociative-math`, `-freciprocal-math`, `-fno-signed-zeros`, `-fno-honor-nans`, `-fno-honor-infinities`, `-fexcess-precision=fast` | `can change floating-point results` |
  | `W0701` | `-ffp-contract=on`, `-ffp-contract=fast`, `-std=gnu…`, `--std=gnu…`, and `--std` followed by a token starting with `gnu` (both quoted together, `"--std gnu11"`) | `lets the system compiler fuse floating-point operations` |
  | `W0701` | `-mdaz-ftz` | `flushes subnormal floating-point values to zero` |
  | `W0701` | `-fsingle-precision-constant` | `rounds f64 constants to f32` |
  | `W0701` | `-mfpmath=…` with a value other than `sse`, `-mno-sse`, `-mno-sse2`, `-m32` | `can compute floating-point operations with more precision than their type` |
  | `W0701` | `-fexec-charset=…` | `can change the bytes of strings` |
  | `W0701` | `-fsanitize=…` whose list contains `float-divide-by-zero` | `reports float division by zero, which has a defined result, as an error` |
  | `W0701` | `-D…`, `-U…` | `can change the generated target code before it is compiled` |
  | `W0702` | tokens not starting with `-` (extra input files, response files `@…`); tokens starting with `-I…`, `-i…`, `-B…`, `-L…`, `-l…`, `-T…`, `-X…`, `-Wp,…`, `-Wa,…`, `-Wl,…`, `--config…`, `-specs…`, `--specs…`, `--sysroot…`; tokens `-nostdinc`, `-nostdlib`, `-nostartfiles`, `-nodefaultlibs`, `-nolibc` | `brings in files, code or options that rotor does not check` |

  Not warned: the guaranteed flags above, other flags outside the table (for example `-Wall`, `-march=native`, `-ffp-contract=off`), and
  fast-math family members that change nothing in v0.1 (`-fno-math-errno`, `-fno-trapping-math`, `-fcx-limited-range`, `-fapprox-func`).
  Rotor only reads the text of `cflags`: flags from a `cc` wrapper script, the system compiler's built-in configuration files, and environment variables are not visible.
  These warnings are not a security boundary; the trust model below does not change.
- **Trust model.** `rotor.toml` is trusted like a Makefile: `rotor build` runs the `cc` program with the project's `cflags`, and `rotor run` runs the project's binary. Building a project means trusting `rotor.toml` and its sources; inspect both before building
  someone else's project.
- `build.out` **MUST** be a path relative to the project folder, with no `..` segments and without a leading `/` or drive letter (`E0701`). No segment may start with
  `-` or `@` (`E0701`, a message explaining that the system compiler would read it as an option or a response file,
  same hint as the `..` rule). Every file path rotor writes in `cc` arguments begins with `/` or `./`, so it is never read as an option or response
  file, also when the folder in `rotor build <dir>` starts with `-` or `@`. The text rotor itself prints (`rotor: built ...`, diagnostics) does not change.
- If the system compiler rejects the generated target code, `rotor build` reports `E0706` and prints the system compiler's output as-is along with the
  `cc` and `cflags` used, with a hint explaining that the failure may be a bug in rotor or a system compiler limit (for example a very large or deeply nested program) and asking the user to report it. Rotor does not guess the cause from the system compiler's output. That failure is not an ICE, because its cause may be the user's `cflags`
  (for example `-Werror`) or a limit of the system compiler itself.

## 12.4 The `rotor` CLI

| Command | Meaning |
|---|---|
| `rotor build <dir>` | Compile the project in `<dir>`. Result: binary `<out>/bin/<name>`, and translated code in `<out>/gen/` (`<name>.gex.c`, `gx_rt.c`, `gx_rt.h`, `gx_std.h`) |
| `rotor run <dir>` | `build`, then run the binary. The exit code is passed through. A program terminated by signal N: rotor prints `rotor run: program killed by signal N` to stderr and exits with code 128 + N, like a shell |
| `rotor test <dir>` | Compile and run all `test` blocks (§12.2) |
| `rotor --version` | Print `rotor 0.1.0-draft` |

- The `<dir>` argument is required (write `.` for the current folder). There is no search for `rotor.toml` in parent folders.
- **Input files.** `rotor.toml` and every source file **MUST** be regular files; pipes, devices, and sockets are `E0707`, rejected before opening.
  Symlinks to regular files are accepted.
- **Output tree.** Every path component from the project folder to `<out>`, as well as `<out>/gen` and `<out>/bin`, that is a symlink is `E0708`, without writing anything. Result files are deleted first, then
  created new; rotor never writes through a symlink or hard link. Races with other processes that modify folders at the same time are not covered.
- Package names `gen`, `bin`, and `gx_rt` are valid: the binary and translated code do not share a parent directory, and translated program files end with `.gex.c`.
- `rotor expand` is reserved: prints `expand is not available in v0.1` and exits with code 2.
