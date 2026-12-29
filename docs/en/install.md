# Installing Gear-X

The Gear-X compiler is called `rotor`. It translates `.gex` source code into portable source code, then invokes the system compiler to produce a binary program.

## 1. System Requirements

- **Operating System:** Linux (`x86_64`) is the current primary target. Windows through WSL2 is only a workaround; native Windows builds are not covered yet.
- **System compiler:** GCC (version 9 minimum) or Clang (version 10 minimum).
- **Build toolchain:** Version 1.22 minimum (see `go.mod`).
- **Build tools:** `git` and `make`.

> [!WARNING]
> **Honest note:** Development and builds currently focus on Linux `x86_64` first because Gear-X is still experimental. Other platforms and architectures, including Windows (with or without WSL2), are not yet tested or guaranteed and may break without notice.

[!HELP] Find an issue? [Help us on GitHub](gearx://github).

## Current Version (0.0.3)

| OS | Architecture | Status |
|:---:|---|---|
| **Linux** | `x86_64` | ✅ Live |
| | ARM | 🚧 Work in progress |
| **Windows** | `x86_64` | ⚠️ Unstable, but can run |
| | ARM | ❌ Do not use |
| **BSD** | `x86_64` | ❌ Do not use |
| | ARM | ❌ Do not use |
| **macOS** | `x86_64` | ❌ Do not use |
| | ARM | ❌ Do not use |
| **No OS (bare-metal)** | — | ⏳ In progress |

## 2. Building `rotor` from Source

The Makefile's `build` target builds `rotor` from the project source.

```bash
git clone https://example.org/gearx.git
cd gearx
make build
```

This produces the binary at `bin/rotor` (on native Windows: `bin/rotor.exe`). Check whether the `rotor` binary is ready to run:

```bash
./bin/rotor --version
```

Output:

```text
rotor 0.0.3
```

Optionally, run the tests or the project's full checks:

```bash
make test
make check
```

`make check` runs the hidden-character check, formatting checks, static analysis, and the full test suite. The Makefile has no `install` target; run `./bin/rotor` directly or copy the binary into a directory on `PATH`, for example:

```bash
sudo install -m 755 bin/rotor /usr/local/bin/rotor
```

## 3. Creating Your First Project

Create a project folder containing a `rotor.toml` configuration file and a `src/` folder:

```text
hello/
├── rotor.toml
└── src/
    └── main.gex
```

Contents of `rotor.toml`:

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

Contents of `src/main.gex`:

```gex
use std;

pub fn main() -> void ? std.IoE {
    std.print("let's build and soar 🚀\n")?;
}
```

## 4. Running the Program

Use `rotor run` to build and run the program at once, or `rotor build` to produce only the binary:

```bash
rotor run ./hello
```

Output:

```text
let's build and soar 🚀
```

The compiled output is stored in `build/bin/hello`, while the translated portable source code can be viewed in `build/gen/`.
