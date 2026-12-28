# Diagnostics & Support Guide

When the compiler rejects code, `rotor` displays an error code, the line and column location, the reason for rejection, and a repair hint.

## How to Read Error Messages

Example message from `rotor`:

```text
src/main.gex:18:15: error[E0570]: method "bump" takes 'self: lend mut'; call it as 'mut c.bump(...)'
  hint: 'mut' shows at the call that c can change
```

- **`error[E0570]`** — Error category code.
- **`src/main.gex:18:15`** — File, line number, and column where the error occurred.
- **`hint:`** — A direct step to fix the code.

## Error Code Groups

| Code | Category |
|---|---|
| `E01xx` | Invalid character or literal spelling |
| `E02xx` | Syntax errors and block structure spelling |
| `E03xx` | Name not found, private-by-default/`pub` visibility, or `Inject` block rules |
| `E04xx` | Data type mismatch, literal value bounds, or `struct`/`enum`/`union` rules |
| `E05xx` | `const` variable mutation, `lend` / `lend mut` parameter reference rules, and `mut` calls |
| `E06xx` | `match` arm completeness and error propagation with `?` |
| `E07xx` | `rotor.toml` configuration and compilation process |
