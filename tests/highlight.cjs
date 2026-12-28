const assert = require("node:assert/strict");
const highlight = require("../assets/highlight.js");

let passed = 0;

function test(name, fn) {
  fn();
  passed += 1;
  console.log(`ok ${passed} - ${name}`);
}

test("Gear-X keywords, types, functions, numbers, and comments are highlighted", () => {
  const html = highlight.highlightGex(
    'pub fn main() -> void ? std.IoE {\n    const x: u8 = 0x2A + 1_000; // sum\n}'
  );
  assert.match(html, /<span class="tok-kw">pub<\/span>/);
  assert.match(html, /<span class="tok-kw">fn<\/span>/);
  assert.match(html, /<span class="tok-fn">main<\/span>/);
  assert.match(html, /<span class="tok-ty">void<\/span>/);
  assert.match(html, /<span class="tok-ty">u8<\/span>/);
  assert.match(html, /<span class="tok-ty">IoE<\/span>/);
  assert.match(html, /<span class="tok-num">0x2A<\/span>/);
  assert.match(html, /<span class="tok-num">1_000<\/span>/);
  assert.match(html, /<span class="tok-com">\/\/ sum<\/span>/);
  assert.match(html, /<span class="tok-kw">const<\/span>/);
});

test("Gear-X strings and character literals are not highlighted internally", () => {
  const html = highlight.highlightGex('const s = "use 123 // not comment"; const c = \'u8\'; // real comment');
  assert.match(html, /<span class="tok-str">&quot;use 123 \/\/ not comment&quot;<\/span>/);
  assert.match(html, /<span class="tok-str">&#39;u8&#39;<\/span>/);
  assert.doesNotMatch(html, /<span class="tok-kw">use<\/span>/);
  assert.doesNotMatch(html, /<span class="tok-num">123<\/span>/);
  assert.equal((html.match(/tok-com/g) || []).length, 1);
  assert.match(html, /<span class="tok-com">\/\/ real comment<\/span>/);
});

test("highlighting escapes HTML in code and token values", () => {
  const html = highlight.highlightGex('<img src=x onerror="alert(1)">');
  assert.doesNotMatch(html, /<img/i);
  assert.doesNotMatch(html, /<script/i);
  const text = html.replace(/<[^>]*>/g, "");
  assert.equal(text, "&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
});

test("TOML, Bash, and EBNF blocks use the shared token classes", () => {
  const toml = highlight.highlightToml('[package]\nname = "hello" # note\ncount = 2\nenabled = true');
  assert.match(toml, /<span class="tok-kw">\[package\]<\/span>/);
  assert.match(toml, /<span class="tok-ty">name<\/span> = <span class="tok-str">&quot;hello&quot;<\/span> <span class="tok-com"># note<\/span>/);
  assert.match(toml, /<span class="tok-num">2<\/span>/);
  assert.match(toml, /<span class="tok-kw">true<\/span>/);

  const bash = highlight.highlightBash("sudo install -m 755 bin/rotor /usr/local/bin/rotor # install");
  assert.match(bash, /<span class="tok-kw">sudo<\/span> <span class="tok-kw">install<\/span>/);
  assert.match(bash, /<span class="tok-com"># install<\/span>/);

  const ebnf = highlight.highlightEbnf('file = { use_decl } ; (* note *)\nnext = "x" ;');
  assert.match(ebnf, /<span class="tok-fn">file<\/span> <span class="tok-op">=<\/span>/);
  assert.match(ebnf, /<span class="tok-ty">use_decl<\/span>/);
  assert.match(ebnf, /<span class="tok-com">\(\* note \*\)<\/span>/);
  assert.match(ebnf, /<span class="tok-str">&quot;x&quot;<\/span>/);
});

test("text and unknown languages stay escaped plain text", () => {
  const text = highlight.highlight("<b>raw</b>", "text");
  assert.equal(text, "&lt;b&gt;raw&lt;/b&gt;");
  const unknown = highlight.highlight("<b>raw</b>", "unknown");
  assert.equal(unknown, "&lt;b&gt;raw&lt;/b&gt;");
});

test("copy buttons apply only to code snippet languages, not text/output", () => {
  for (const lang of ["gex", "gearx", "toml", "bash", "ebnf"]) {
    assert.equal(highlight.isCopyableLanguage(lang), true, lang);
  }
  for (const lang of ["text", "plain", "txt", "unknown", ""]) {
    assert.equal(highlight.isCopyableLanguage(lang), false, lang);
  }
});

console.log(`${passed} highlight tests passed.`);
