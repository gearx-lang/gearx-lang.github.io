# Hello World

This page shows how to create and run your first Gear-X project.

## 1. Setting Up the Project Structure

Every Gear-X project has a `rotor.toml` configuration file at the project root and a `src/` folder for all `.gex` source files. The entry file referenced by the configuration is `src/main.gex`.

```text
hello/
├── rotor.toml
└── src/
    └── main.gex
```

The `src/` folder is required because all `.gex` files in a project live there, not at the project root.

## 2. Filling In `rotor.toml`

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

## 3. Writing the Hello World Program

Create the file `src/main.gex`:

```gex
use std;

pub fn main() -> void ? std.IoE {
    std.print("Hello, World!\n")?;
}
```

`std.print` can fail, so `main` lists the possible error `std.IoE` in its return type and the call is marked with `?`.

## 4. Running the Program

Run the project from inside the `hello` folder:

```bash
rotor run .
```

Output:

```text
Hello, World!
```

To build only the binary, use `rotor build .`. The compiled program is stored at `build/bin/hello`, while the translated portable source code can be viewed in `build/gen/`.

## 5. Adding Files in `src/`

All project source code stays inside `src/`. Other `.gex` files can be added to that folder and used as modules with `use module_name;` from `src/main.gex`, without writing the file extension. The program entry point still follows `entry` in `rotor.toml`, which is `src/main.gex`.
