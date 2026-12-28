/* v0.0.1 examples. Output bytes are UTF-8 stdout, not machine code. */
(function(root) {
  const examples = [
  {
    "name": "hello_world",
    "tab": "helloTab",
    "note": "helloNote",
    "code": "use std;\n\npub fn main() -> void ? std.IoE {\n    std.print(\"Hello, Gear-X!\\n\")?;\n}\n",
    "stdout": "Hello, Gear-X!\n",
    "hex": "48 65 6c 6c 6f 2c 20 47 65 61 72 2d 58 21 0a"
  },
  {
    "name": "arithmetic_wrapping",
    "tab": "wrapTab",
    "note": "wrapNote",
    "code": "use std;\n\npub fn main() -> void ? std.IoE {\n    const counter: u8 = 250;\n    const small: u8 = 5;\n    const factor: u8 = 20;\n    const signed_max: i8 = 127;\n    std.print_uint(widen(counter +% 10))?;\n    std.print(\"\\n\")?;\n    std.print_uint(widen(small -% 9))?;\n    std.print(\"\\n\")?;\n    std.print_uint(widen(factor *% 20))?;\n    std.print(\"\\n\")?;\n    std.print_int(widen(signed_max +% 1))?;\n    std.print(\"\\n\")?;\n}\n",
    "stdout": "4\n252\n144\n-128\n",
    "hex": "34 0a 32 35 32 0a 31 34 34 0a 2d 31 32 38 0a"
  },
  {
    "name": "arithmetic_errors",
    "tab": "checkedTab",
    "note": "checkedNote",
    "code": "use std;\n\npub fn main() -> void ? std.IoE {\n    const minimum: i8 = -128;\n    const negative_one: i8 = -1;\n    const zero: i8 = 0;\n    match (minimum /? zero) {\n        ok(_) => std.print(\"Unexpected success\\n\")?,\n        err(problem) => explain_arithmetic(problem)?,\n    }\n    match (minimum /? negative_one) {\n        ok(_) => std.print(\"Unexpected success\\n\")?,\n        err(problem) => explain_arithmetic(problem)?,\n    }\n    match (minimum %? negative_one) {\n        ok(_) => std.print(\"Unexpected success\\n\")?,\n        err(problem) => explain_arithmetic(problem)?,\n    }\n}\nfn explain_arithmetic(problem: ArithE) -> void ? std.IoE {\n    match problem {\n        Overflow => std.print(\"Overflow\\n\")?,\n        DivZero => std.print(\"DivZero\\n\")?,\n        NotFinite => std.print(\"NotFinite\\n\")?,\n    }\n}\n",
    "stdout": "DivZero\nOverflow\nOverflow\n",
    "hex": "44 69 76 5a 65 72 6f 0a 4f 76 65 72 66 6c 6f 77\n0a 4f 76 65 72 66 6c 6f 77 0a"
  },
  {
    "name": "integer_conversions",
    "tab": "conversionTab",
    "note": "conversionNote",
    "code": "use std;\n\npub fn main() -> void ? std.IoE {\n    const small: u8 = 200;\n    const widened: u16 = widen(small);\n    const packet: u16 = 0x1234;\n    const low_byte: u8 = wrap(packet);\n    std.print_uint(widen(widened))?; std.print(\"\\n\")?;\n    std.print_uint(widen(low_byte))?; std.print(\"\\n\")?;\n    match fit_byte(255) {\n        ok(value) => {\n            std.print_uint(widen(value))?;\n            std.print(\"\\n\")?;\n        },\n        err(problem) => explain_arithmetic(problem)?,\n    }\n    match fit_byte(256) {\n        ok(value) => {\n            std.print_uint(widen(value))?;\n            std.print(\"\\n\")?;\n        },\n        err(problem) => explain_arithmetic(problem)?,\n    }\n}\n\nfn fit_byte(value: u16) -> u8 ? ArithE {\n    return narrow(value)?;\n}\nfn explain_arithmetic(problem: ArithE) -> void ? std.IoE {\n    match problem {\n        Overflow => std.print(\"Overflow\\n\")?,\n        DivZero => std.print(\"DivZero\\n\")?,\n        NotFinite => std.print(\"NotFinite\\n\")?,\n    }\n}\n",
    "stdout": "200\n52\n255\nOverflow\n",
    "hex": "32 30 30 0a 35 32 0a 32 35 35 0a 4f 76 65 72 66\n6c 6f 77 0a"
  }
];
  if (typeof module === "object" && module.exports) module.exports = examples;
  else root.GearXExamples = examples;
})(typeof globalThis === "object" ? globalThis : this);
