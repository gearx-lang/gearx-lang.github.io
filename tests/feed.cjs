const assert = require("node:assert/strict");
const { renderDevlogFeed } = require("../build");

let passed = 0;
const hadSiteUrl = Object.prototype.hasOwnProperty.call(process.env, "SITE_URL");
const previousSiteUrl = process.env.SITE_URL;
delete process.env.SITE_URL;

function test(name, fn) {
  fn();
  passed += 1;
  console.log(`ok ${passed} - ${name}`);
}

try {
  test("English DevLog feed contains RSS items", () => {
    const xml = renderDevlogFeed("en");
    assert.match(xml, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
    assert.match(xml, /<rss version="2\.0" xmlns:atom="http:\/\/www\.w3\.org\/2005\/Atom">/);
    assert.match(xml, /<title>Gear-X DevLog<\/title>/);
    assert.match(xml, /<link>devlog\.html<\/link>/);
    assert.match(xml, /<atom:link href="feed\.xml" rel="self" type="application\/rss\+xml"\/>/);
    assert.match(xml, /<language>en<\/language>/);
    assert.match(xml, /<lastBuildDate>Wed, 02 Dec 2026 00:00:00 GMT<\/lastBuildDate>/);
    assert.match(xml, /<title>Beta Release v0\.0\.1 — December 2, 2026<\/title>/);
    assert.match(xml, /<link>devlog\.html#december-2-2026<\/link>/);
    assert.match(xml, /<pubDate>Wed, 02 Dec 2026 00:00:00 GMT<\/pubDate>/);
    assert.match(xml, /<guid isPermaLink="false">gearx-devlog-en-beta-release-v0-0-1-2026-12-02<\/guid>/);
    assert.match(xml, /<description>&lt;ul&gt;/);
    assert.doesNotMatch(xml, /Early language history/);
  });

  test("Indonesian DevLog feed uses localized dates and links", () => {
    const xml = renderDevlogFeed("id");
    assert.match(xml, /<title>DevLog Gear-X<\/title>/);
    assert.match(xml, /<link>devlog\.id\.html<\/link>/);
    assert.match(xml, /<atom:link href="feed\.id\.xml" rel="self" type="application\/rss\+xml"\/>/);
    assert.match(xml, /<language>id<\/language>/);
    assert.match(xml, /<title>Beta Release v0\.0\.1 — 2 Desember 2026<\/title>/);
    assert.match(xml, /<link>devlog\.id\.html#2-desember-2026<\/link>/);
    assert.match(xml, /<pubDate>Wed, 02 Dec 2026 00:00:00 GMT<\/pubDate>/);
    assert.match(xml, /<description>&lt;ul&gt;/);
    assert.doesNotMatch(xml, /Sejarah awal bahasa/);
  });

  test("SITE_URL produces absolute feed links", () => {
    process.env.SITE_URL = "https://gearx.example/";
    try {
      const en = renderDevlogFeed("en");
      assert.match(en, /<link>https:\/\/gearx\.example\/devlog\.html<\/link>/);
      assert.match(en, /<atom:link href="https:\/\/gearx\.example\/feed\.xml"/);
      assert.match(en, /<link>https:\/\/gearx\.example\/devlog\.html#december-2-2026<\/link>/);

      const id = renderDevlogFeed("id");
      assert.match(id, /<atom:link href="https:\/\/gearx\.example\/feed\.id\.xml"/);
      assert.match(id, /<link>https:\/\/gearx\.example\/devlog\.id\.html#2-desember-2026<\/link>/);
    } finally {
      delete process.env.SITE_URL;
    }
  });

  console.log(`\n${passed} feed tests passed.`);
} finally {
  if (hadSiteUrl) process.env.SITE_URL = previousSiteUrl;
}
