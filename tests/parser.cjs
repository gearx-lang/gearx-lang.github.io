const assert = require("node:assert/strict");
const { renderMarkdown } = require("../build");

let passed = 0;

function test(name, fn) {
  fn();
  passed += 1;
  console.log(`ok ${passed} - ${name}`);
}

test("raw HTML is escaped", () => {
  const script = renderMarkdown("<script>alert(1)</script>", true, "en");
  assert.match(script, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.doesNotMatch(script, /<script/i);

  const image = renderMarkdown('<img src=x onerror="alert(1)">', true, "en");
  assert.doesNotMatch(image, /<img/i);
  assert.doesNotMatch(image, /<[^>]+\son[a-z]+\s*=/i);
});

test("unsafe link protocols are rejected", () => {
  const payloads = [
    "[x](javascript:alert(1))",
    "[x](JaVaScRiPt:alert(1))",
    "[x](javascript&#58;alert(1))",
    "[x](vbscript:msgbox(1))",
    "[x](data:text/html,<script>alert(1)</script>)",
    "[x](file:///etc/passwd)",
    "![x](javascript:alert(1))"
  ];

  for (const payload of payloads) {
    const html = renderMarkdown(payload, true, "en");
    assert.doesNotMatch(html, /<a\b[^>]*\bhref="(?:javascript|vbscript|data|file):/i);
    assert.doesNotMatch(html, /<img\b/i);
  }
});

test("attribute injection attempts stay escaped text", () => {
  const payloads = [
    '[x](foo" onmouseover="alert(1))',
    "[x](foo' onclick='alert(1))",
    '<a id="x" onclick="alert(1)"></a>'
  ];

  for (const payload of payloads) {
    const html = renderMarkdown(payload, true, "en");
    assert.doesNotMatch(html, /<[^>]+\son[a-z]+\s*=/i);
    assert.doesNotMatch(html, /<a\s+id="x"/i);
  }
});

test("safe links remain usable and are rewritten", () => {
  assert.equal(
    renderMarkdown("[site](https://example.com/a?b=1&c=2)", true, "en"),
    '<p><a href="https://example.com/a?b=1&amp;c=2">site</a></p>\n'
  );
  assert.equal(
    renderMarkdown("[mail](mailto:test@example.com)", true, "en"),
    '<p><a href="mailto:test@example.com">mail</a></p>\n'
  );
  assert.equal(
    renderMarkdown("[Install](install.md)", true, "id"),
    '<p><a href="install.id.html">Install</a></p>\n'
  );
  assert.equal(
    renderMarkdown("[Install](install.md)", false, "en"),
    '<p><a href="docs/install.html">Install</a></p>\n'
  );
  assert.equal(
    renderMarkdown("[Install](install.md)", false, "id"),
    '<p><a href="docs/install.id.html">Install</a></p>\n'
  );
});

test("explicit anchors become heading ids and paragraph anchors", () => {
  const heading = renderMarkdown('<a id="custom-id"></a>\n\n## Judul', true, "en");
  assert.match(heading, /<h2 id="custom-id">Judul<\/h2>/);
  assert.doesNotMatch(heading, /custom-id.*custom-id/);

  const paragraph = renderMarkdown('<a id="para-anchor"></a>\n\nTeks', true, "en");
  assert.equal(paragraph, '<a id="para-anchor"></a>\n<p>Teks</p>\n');
});

test("headings keep the existing slug format", () => {
  const html = renderMarkdown("## 1. Parameter (`lend`) & Kutipan", true, "en");
  assert.match(html, /<h2 id="1-parameter-lend-kutipan">/);
});

test("tables keep the responsive wrapper", () => {
  const html = renderMarkdown("| A | B |\n|---|---|\n| x | y |", true, "en");
  assert.match(html, /<div class="table-wrap"><table>/);
  assert.match(html, /<th>A<\/th>/);
  assert.match(html, /<td>y<\/td>/);
});

test("tables merge grouped rows with blank first cells", () => {
  const html = renderMarkdown("| OS | Arch |\n|---|---|\n| Linux | x86_64 |\n| | ARM |", true, "en");
  assert.match(html, /<tbody>/);
  assert.match(html, /<td rowspan="2">Linux<\/td>/);
  assert.match(html, /<tr>\n<td>ARM<\/td>/);
});

test("fenced code keeps its language class and escapes content", () => {
  const html = renderMarkdown('```gex\nstd.print("hi");\n```', true, "en");
  assert.match(html, /<pre><code class="language-gex">/);
  assert.match(html, /std\.print\(&quot;hi&quot;\);/);
  assert.doesNotMatch(html, /<code[^>]*>std\.print\("hi"\);/);
});

test("standalone HTML comments are dropped", () => {
  const html = renderMarkdown("<!-- catatan internal -->\n\nTeks", true, "en");
  assert.equal(html, "<p>Teks</p>\n");
});

test("central site links resolve through the gearx link scheme", () => {
  const html = renderMarkdown("[repo](gearx://github)", true, "en");
  assert.equal(
    html,
    '<p><a href="https://github.com/gearx-lang/gearx">repo</a></p>\n'
  );
  assert.equal(
    renderMarkdown("[missing](gearx://missing)", true, "en"),
    '<p><a href="#">missing</a></p>\n'
  );
});

test("warning callouts become styled callouts with a localized production warning", () => {
  const html = renderMarkdown("> [!WARNING]\n> **Early software.** Do not use in production.", true, "en");
  assert.match(html, /<blockquote class="warning-callout" data-footer="Do not use in production">/);
  assert.match(html, /<strong>Early software\.<\/strong>/);
  assert.doesNotMatch(html, /\[!WARNING\]/);

  const id = renderMarkdown("> [!WARNING]\n> **Perangkat lunak awal.**", true, "id");
  assert.match(id, /data-footer="Jangan gunakan di produksi"/);
});

test("help notes become small GitHub-linked paragraphs without the marker", () => {
  const html = renderMarkdown("[!HELP] Find an issue? [Help us on GitHub](https://github.com).", true, "en");
  assert.match(
    html,
    /<p class="warning-help">Find an issue\? <a href="https:\/\/github\.com">Help us on GitHub<\/a>\.<\/p>/
  );
  assert.doesNotMatch(html, /\[!HELP\]/);
});

console.log(`\n${passed} parser tests passed.`);
