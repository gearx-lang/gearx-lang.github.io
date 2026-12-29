#!/usr/bin/env node
/**
 * GEAR-X WEB v2 — Markdown-to-HTML & Automatic Slug Generator Engine
 *
 * Scans all /docs/*.md files, cleans internal audit references if any,
 * generates /docs/<slug>.html + /docs/manifest.json, and builds top-level
 * index.html, install.html, docs.html, support.html, community.html,
 * blog.html, and devlog.html.
 */

const fs = require("fs");
const path = require("path");
const MarkdownIt = require("markdown-it");
const SITE_LINKS = require("./site-links");
const { renderSiteNotice } = require("./site-notice");

const ROOT_DIR = __dirname;
const DOCS_DIR = path.join(ROOT_DIR, "docs");
const CONTENT_DIR = path.join(ROOT_DIR, "content");

function toSlug(filename) {
  const base = filename.replace(/\.md$/i, "");
  return base
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function slugifyHeading(text) {
  return text
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/[^\w\s.-]/g, "")
    .trim()
    .replace(/[\s.]+/g, "-");
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Strip internal QA/spec/decision notes so markdown files read naturally for human users
 */
function sanitizeHumanMarkdown(md) {
  let s = md.replace(/\r\n/g, "\n");
  s = s.replace(/^<!--[\s\S]*?-->\n?/gm, "");
  s = s.replace(/^# Gear-X v0\.0\.1.*$/m, "# Materi Dasar Bahasa");
  s = s.replace(/^# Gear-X v0\.0\.2.*$/m, "# Struct, Referensi (lend), Method (Inject), dan Enum");
  s = s.replace(/- \[0\. Tentang dokumen\]\(#0-tentang-dokumen\)\n?/g, "");
  s = s.replace(/- \[Lampiran B — Verifikasi\]\(#lampiran-b--verifikasi\)\n?/g, "");
  s = s.replace(/## 0\. Tentang dokumen[\s\S]*?(?=<a id="1-memulai"><\/a>)/g, "");
  s = s.replace(/## Lampiran B — Verifikasi[\s\S]*$/g, "");
  s = s.replace(/<a id="lampiran-b--verifikasi"><\/a>[\s\S]*$/g, "");
  s = s.replace(/\s*\(kriteria tanpa magic, D-032\)/g, "");
  s = s.replace(/D-012 mewajibkan pilihan overflow ditulis:/g, "Pilihan overflow wajib ditulis:");
  s = s.replace(/D-016 memakai xor, and, or, dan not agar niat terbaca\./g, "Operator logika memakai and, or, dan not agar niat terbaca.");
  s = s.replace(/D-011 melarang konversi implisit\./g, "Konversi implisit tidak diizinkan.");
  s = s.replace(/\s*D-037 memperjelas aturan modulo\./g, "");
  s = s.replace(/\s*sesuai D-030,/g, "");
  s = s.replace(/D-018 memilih fungsi output bertipe\./g, "Output standar memakai fungsi bertipe.");
  s = s.replace(/## Daftar isi\n\n0\. Tentang dokumen;[\s\S]*?(?=## 2\. Deklarasi dan literal)/g, "");
  s = s.replace(/## B\. Verifikasi[\s\S]*?(?=### 12\. Method dan blok `Inject` pada `struct`)/g, "\n---\n\n");
  s = s.replace(/### 12\. Method dan blok `Inject` pada `struct`[^\n]*/g, "## 12. Method dan blok `Inject` pada `struct`");
  s = s.replace(/### 13\./g, "## 13.");
  s = s.replace(/### 14\./g, "## 14.");
  s = s.replace(/### 15\. `enum`[^\n]*/g, "## 15. `enum`, perbandingan `==`/`!=`, `match`, dan `immune`");
  s = s.replace(/### 16\./g, "## 16.");
  s = s.replace(/### 17\.[\s\S]*$/g, "");
  s = s.replace(/^Rujukan:.*$\n?/gm, "");
  s = s.replace(/^\*\*Coba sendiri\.\*\*.*$\n?/gm, "");
  s = s.replace(/\s*\[C lengkap kasus ini\]\([^)]+\)\./g, "");
  s = s.replace(/,\s*sesuai\s+D-\d+(?:\/D-\d+)*/g, "");
  s = s.replace(/\s*—\s*DOC-[0-9.-]+\./g, ".");
  s = s.replace(/^`src\/main\.gex`\.\n?/gm, "");
  s = s.replace(/^Output; stderr kosong, exit 0.*$/gm, "Output:");
  s = s.replace(/^stderr: kosong \(0 byte\)\.\n?/gm, "");
  s = s.replace(/^Konfigurasi kasus yang benar-benar digunakan untuk GCC O0:$/gm, "Contoh konfigurasi `rotor.toml`:");
  s = s.replace(/^Diagnostik asli; build exit `1`:$/gm, "Pesan error compiler:");
  s = s.replace(/Deklarasi User di bawah disalin apa adanya dari spec §4\.2; main ditambahkan agar deklarasi benar-benar dipakai\./g, "");
  s = s.replace(/E0502 saat ini menyebut parameter sebagai const; lihat QA-0\.0\.2-001\./g, "");
  s = s.replace(/Semua kasus berada di `cases\/v0\.0\.2\/<nama>\/`\.\s*/g, "");
  s = s.replace(/\s*\((?:D-\d+|Q-\d+|RFC-\d+|QA-[0-9.-]+|spec [^)]+|IDENTITY [^)]+)[^)]*\)/g, "");
  s = s.replace(/```gearx/g, "```gex");
  return s;
}

function rewriteHref(href, isInsideDocsDir, lang) {
  if (!href) return "#";
  const siteLinkMatch = String(href).match(/^gearx:\/\/([a-z0-9_-]+)\/?$/i);
  if (siteLinkMatch) {
    const key = siteLinkMatch[1].toLowerCase();
    return SITE_LINKS[key] || "#";
  }
  if (/^(https?:|mailto:|#)/i.test(href)) return href;

  const hashIdx = href.indexOf("#");
  const rawPath = hashIdx >= 0 ? href.slice(0, hashIdx) : href;
  const hashPart = hashIdx >= 0 ? href.slice(hashIdx) : "";

  if (rawPath.toLowerCase().endsWith(".md") || rawPath.toLowerCase().endsWith(".html")) {
    const baseName = path.basename(rawPath).replace(/\.(md|html)$/i, "");
    const slug = toSlug(baseName).replace(/\.id$/i, "");
    const suffix = lang === "id" ? ".id" : "";
    return (isInsideDocsDir ? `${slug}${suffix}.html` : `docs/${slug}${suffix}.html`) + hashPart;
  }

  return href;
}

const markdown = new MarkdownIt({
  html: false,
  linkify: false,
  typographer: false,
  breaks: false
});

markdown.validateLink = (url) => {
  const compact = String(url).trim().replace(/[\u0000-\u0020]+/g, "").toLowerCase();
  if (/^(?:javascript|vbscript|file|data):/.test(compact)) return false;
  const scheme = compact.match(/^([a-z][a-z0-9+.-]*):/);
  if (scheme) {
    return scheme[1] === "http" || scheme[1] === "https" || scheme[1] === "mailto" || scheme[1] === "gearx";
  }
  return true;
};

markdown.renderer.rules.softbreak = () => " ";
markdown.renderer.rules.table_open = () => '<div class="table-wrap"><table>\n';
markdown.renderer.rules.table_close = () => "</table></div>\n";

function applyTableRowspans(html) {
  return html.replace(/<tbody>([\s\S]*?)<\/tbody>/g, (match, body) => {
    const segments = body.split(/(?=<tr>)/);
    const spans = new Map();
    let group = -1;

    for (let i = 0; i < segments.length; i += 1) {
      const segment = segments[i];
      if (!segment.startsWith("<tr>")) continue;
      const cell = segment.match(/^<tr>\s*<td[^>]*>([\s\S]*?)<\/td>/);
      if (!cell) continue;

      if (cell[1].trim() !== "") {
        group = i;
        continue;
      }
      if (group === -1) continue;

      segments[i] = segment.replace(/^<tr>\s*<td[^>]*>[\s\S]*?<\/td>/, "<tr>");
      spans.set(group, (spans.get(group) || 1) + 1);
    }

    for (const [index, span] of spans) {
      segments[index] = segments[index].replace(
        /^<tr>(\s*)<td/,
        `<tr>$1<td rowspan="${span}"`
      );
    }

    return `<tbody>${segments.join("")}</tbody>`;
  });
}

markdown.core.ruler.after("inline", "callouts", (state) => {
  const tokens = state.tokens;
  const warningMarker = /^\[!WARNING\]\s*/;
  const helpMarker = /^\[!HELP\]\s*/;
  const lang = String((state.env && state.env.lang) || "en").toLowerCase();
  const doNotUse = lang.indexOf("id") === 0 ? "Jangan gunakan di produksi" : "Do not use in production";

  function stripMarker(inline, marker) {
    if (!inline || !marker.test(inline.content)) return false;
    inline.content = inline.content.replace(marker, "").replace(/^\s+/, "");
    if (inline.children && inline.children.length && inline.children[0].type === "text") {
      inline.children[0].content = inline.children[0].content.replace(marker, "").replace(/^\s+/, "");
    }
    while (inline.children && inline.children.length) {
      const first = inline.children[0];
      if (first.type === "softbreak" || (first.type === "text" && !first.content)) {
        inline.children.shift();
        continue;
      }
      break;
    }
    return true;
  }

  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i].type === "blockquote_open") {
      let inline = null;
      for (let j = i + 1; j < tokens.length && tokens[j].type !== "blockquote_close"; j++) {
        if (tokens[j].type === "inline") {
          inline = tokens[j];
          break;
        }
      }
      if (!stripMarker(inline, warningMarker)) continue;
      tokens[i].attrJoin("class", "warning-callout");
      tokens[i].attrSet("data-footer", doNotUse);
      continue;
    }
    if (tokens[i].type === "paragraph_open") {
      const inline = tokens[i + 1];
      if (inline && inline.type === "inline" && stripMarker(inline, helpMarker)) {
        tokens[i].attrJoin("class", "warning-help");
      }
    }
  }
});

markdown.renderer.rules.heading_open = (tokens, idx, options, env, self) => {
  const token = tokens[idx];
  const line = token.map ? token.map[0] : -1;
  const explicit = env.headingAnchors ? env.headingAnchors.get(line) : null;
  const inline = tokens[idx + 1];
  const id = explicit || slugifyHeading(inline && inline.content ? inline.content : "");
  if (id) token.attrSet("id", id);
  return self.renderToken(tokens, idx, options);
};

markdown.renderer.rules.link_open = (tokens, idx, options, env, self) => {
  const token = tokens[idx];
  const href = token.attrGet("href");
  if (href) {
    token.attrSet("href", rewriteHref(href, Boolean(env.isInsideDocsDir), env.lang || "en"));
  }
  return self.renderToken(tokens, idx, options);
};

function prepareMarkdown(mdText) {
  const lines = mdText.replace(/\r\n/g, "\n").split("\n");
  const anchors = [];
  let inFence = false;

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (trimmed.startsWith("```")) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    if (trimmed.startsWith("<!--") && trimmed.endsWith("-->")) {
      lines[i] = "";
      continue;
    }
    const anchorMatch = trimmed.match(/^<a\s+id="([^"]+)"\s*><\/a>$/i);
    if (anchorMatch) {
      anchors.push({ line: i, id: anchorMatch[1] });
      lines[i] = "";
    }
  }

  const headingAnchors = new Map();
  const inlineAnchors = [];
  for (const anchor of anchors) {
    let next = anchor.line + 1;
    while (next < lines.length && !lines[next].trim()) next++;
    if (next < lines.length && /^#{1,6}\s+/.test(lines[next])) {
      if (!headingAnchors.has(next)) headingAnchors.set(next, anchor.id);
    } else {
      inlineAnchors.push(anchor);
    }
  }

  return { text: lines.join("\n"), headingAnchors, inlineAnchors };
}

function insertAnchorTokens(tokens, anchors) {
  for (const anchor of anchors) {
    let insertAt = tokens.length;
    for (let index = 0; index < tokens.length; index++) {
      const token = tokens[index];
      if (token.level === 0 && token.map && token.map[0] > anchor.line) {
        insertAt = index;
        break;
      }
    }
    tokens.splice(insertAt, 0, {
      type: "html_block",
      tag: "",
      nesting: 0,
      attrs: null,
      map: null,
      level: 0,
      children: null,
      content: `<a id="${escapeHtml(anchor.id)}"></a>\n`,
      markup: "",
      info: "",
      meta: null,
      block: true,
      hidden: false
    });
  }
}

function renderMarkdown(mdText, isInsideDocsDir, lang) {
  const prepared = prepareMarkdown(mdText);
  const env = {
    isInsideDocsDir: Boolean(isInsideDocsDir),
    lang: lang || "en",
    headingAnchors: prepared.headingAnchors
  };
  const tokens = markdown.parse(prepared.text, env);
  insertAnchorTokens(tokens, prepared.inlineAnchors);
  return applyTableRowspans(markdown.renderer.render(tokens, markdown.options, env));
}

function extractTitle(mdText, fallbackSlug) {
  const m = mdText.match(/^#\s+(.+)$/m);
  return m ? m[1].trim().replace(/`/g, "") : fallbackSlug;
}

/**
 * 2 Interlocking Vertical Gears (Top & Bottom) + Gear-X
 */
function dualGearsSvg() {
  return `<svg class="dual-gear-svg" viewBox="0 0 64 88" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <g stroke="#ffffff" stroke-width="2.4" stroke-linejoin="round">
      <circle cx="32" cy="26" r="11" />
      <circle cx="32" cy="26" r="4" />
      <path d="M32 9 V13 M32 39 V43 M15 26 H19 M45 26 H49 M20 14 L23 17 M41 35 L44 38 M44 14 L41 17 M23 35 L20 38" stroke-width="3.2" stroke-linecap="round"/>
    </g>
    <g stroke="#ffffff" stroke-width="2.4" stroke-linejoin="round">
      <circle cx="32" cy="61" r="12" />
      <circle cx="32" cy="61" r="4.5" />
      <path d="M26 44.5 L28 48.5 M38 44.5 L36 48.5 M26 77.5 L28 73.5 M38 77.5 L36 73.5 M14.5 55 L18.5 57 M49.5 67 L45.5 65 M14.5 67 L18.5 65 M49.5 55 L45.5 57" stroke-width="3.2" stroke-linecap="round"/>
    </g>
  </svg>`;
}

const UI = {
  en: {
    navLabel: "Main navigation",
    install: "Install",
    docs: "Documentation",
    support: "Support",
    community: "Community",
    blog: "Blog",
    devlog: "DevLog",
    footer: "Gear-X Programming Language",
    sidebarTitle: "Documentation",
    gettingStartedTitle: "Getting Started",
    devlogSidebar: "Changelog"
  },
  id: {
    navLabel: "Navigasi Utama",
    install: "Install",
    docs: "Docs",
    support: "Support",
    community: "Community",
    blog: "Blog",
    devlog: "DevLog",
    footer: "Gear-X Programming Language",
    sidebarTitle: "Dokumentasi",
    gettingStartedTitle: "Getting Started",
    devlogSidebar: "Changelog"
  }
};

function langSuffix(lang) {
  return lang === "id" ? ".id" : "";
}

function renderHeader(prefix, activeNav, lang) {
  const p = prefix || "";
  const s = langSuffix(lang);
  const ui = UI[lang] || UI.en;
  const isAct = (key) => (activeNav === key ? " active" : "");
  return `<header class="site-header">
    <div class="header-inner">
      <nav class="center-nav" aria-label="${ui.navLabel}">
        <div class="nav-group">
          <a class="nav-link${isAct("install")}" href="${p}install${s}.html">${ui.install}</a>
          <a class="nav-link${isAct("docs")}" href="${p}docs${s}.html">${ui.docs}</a>
          <a class="nav-link${isAct("support")}" href="${p}support${s}.html">${ui.support}</a>
        </div>
        <a class="brand-center" href="${p}index${s}.html">
          <span class="brand-wordmark">Gear-X</span>
        </a>
        <div class="nav-group">
          <a class="nav-link${isAct("community")}" href="${p}community${s}.html">${ui.community}</a>
          <a class="nav-link${isAct("blog")}" href="${p}blog${s}.html">${ui.blog}</a>
          <a class="nav-link${isAct("devlog")}" href="${p}devlog${s}.html">${ui.devlog}</a>
        </div>
      </nav>
      <div class="language-control" hidden></div>
    </div>
  </header>`;
}

function renderFooter(prefix, lang) {
  const p = prefix || "";
  const s = langSuffix(lang);
  const ui = UI[lang] || UI.en;
  const rssTitle = lang === "id" ? "Feed RSS DevLog" : "RSS feed for DevLog";
  return `<footer class="site-footer">
    <div class="footer-inner">
      <div class="footer-brand">
        <img class="footer-logo-img" src="${p}assets/gearx-logo-white.png" alt="Gear-X Logo">
        <span>${ui.footer}</span>
      </div>
      <div class="footer-links">
        <a href="${p}install${s}.html">${ui.install}</a>
        <a href="${p}docs${s}.html">${ui.docs}</a>
        <a href="${p}support${s}.html">${ui.support}</a>
        <a href="${p}community${s}.html">${ui.community}</a>
        <a href="${p}blog${s}.html">${ui.blog}</a>
        <a href="${p}devlog${s}.html">${ui.devlog}</a>
        <a class="footer-rss" href="${p}feed${s}.xml" type="application/rss+xml" title="${rssTitle}"><svg class="footer-rss-icon" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false"><path fill="currentColor" d="M6.18 15.64a2.18 2.18 0 1 1 0 4.36 2.18 2.18 0 0 1 0-4.36zM4 4.44A15.56 15.56 0 0 1 19.56 20h-2.83A12.73 12.73 0 0 0 4 7.27zm0 5.66a9.9 9.9 0 0 1 9.9 9.9h-2.83A7.07 7.07 0 0 0 4 12.93z"/></svg>RSS</a>
      </div>
    </div>
  </footer>`;
}

function wrapDocument({ title, prefix, activeNav, bodyHtml, lang = "en", mainClass = "" }) {
  const p = prefix || "";
  const s = langSuffix(lang);
  const feedTitle = lang === "id" ? "DevLog Gear-X RSS" : "Gear-X DevLog RSS";
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)} - Gear-X</title>
  <link rel="icon" type="image/png" href="${p}assets/gearx-logo-white.png">
  <link rel="alternate" type="application/rss+xml" title="${feedTitle}" href="${p}feed${s}.xml">
  <link rel="stylesheet" href="${p}assets/style.css">
</head>
<body${mainClass ? ' class="docs-page"' : ""}>
  ${renderHeader(p, activeNav, lang)}
  ${renderSiteNotice(lang)}
  <main class="site-main${mainClass ? ` ${mainClass}` : ""}">
    ${bodyHtml}
  </main>
  ${renderFooter(p, lang)}
  <script src="${p}assets/highlight.js"></script>
  <script src="${p}assets/language.js"></script>
  <script src="${p}assets/app.js"></script>
</body>
</html>
`;
}

function extractSections(md) {
  const sections = [];
  let pendingAnchor = null;
  for (const rawLine of md.replace(/\r\n/g, "\n").split("\n")) {
    const trimmed = rawLine.trim();
    const anchor = trimmed.match(/^<a\s+id="([^"]+)"\s*><\/a>$/i);
    if (anchor) {
      pendingAnchor = anchor[1];
      continue;
    }
    const heading = rawLine.match(/^##\s+(.+)$/);
    if (!heading) continue;
    const rawTitle = heading[1].trim();
    const title = rawTitle.replace(/`/g, "");
    if (/^(daftar isi|table of contents)$/i.test(title)) continue;
    const id = pendingAnchor || slugifyHeading(rawTitle);
    pendingAnchor = null;
    sections.push({ title, id });
  }
  return sections;
}

function renderDocsPageLayout({ docsList, currentDoc, isInsideDocsDir, lang }) {
  const s = langSuffix(lang);
  const hrefFor = (d, hash = "") =>
    (isInsideDocsDir ? `${d.slug}${s}.html` : `docs/${d.slug}${s}.html`) + (hash ? `#${hash}` : "");
  const bySlug = (slug) => docsList.find((d) => d.slug === slug);

  const docItem = (d, label) => {
    if (!d) return "";
    const activeClass = currentDoc && currentDoc.slug === d.slug ? " active" : "";
    return `<li><a class="sidebar-doc-link${activeClass}" href="${escapeHtml(hrefFor(d))}">${escapeHtml(label || d.title)}</a></li>`;
  };
  const sectionItems = (d) => {
    if (!d) return "";
    return d.sections
      .map(
        (section) =>
          `<li><a class="sidebar-doc-link sidebar-sub-link" href="${escapeHtml(hrefFor(d, section.id))}">${escapeHtml(section.title)}</a></li>`
      )
      .join("\n");
  };

  const introduction = bySlug("introduction");
  const guide = bySlug("panduan");
  const install = bySlug("install");
  const helloWorld = bySlug("hello-world");
  const fundamentals = bySlug("docs-v0.0.1");
  const advanced = bySlug("docs-v0.0.2");
  const specDocs = docsList
    .filter((d) => /^spec-\d{2}-/.test(d.slug))
    .sort((a, b) => a.slug.localeCompare(b.slug));
  const known = new Set([
    "introduction",
    "panduan",
    "install",
    "hello-world",
    "docs-v0.0.1",
    "docs-v0.0.2",
    ...specDocs.map((d) => d.slug)
  ]);
  const others = docsList.filter((d) => !known.has(d.slug));
  const specGroupTitle = lang === "id" ? "4. Spesifikasi Bahasa v0.1" : "4. Language Specification v0.1";
  const specItem = (d) =>
    d.slug === "spec-00-overview" ? docItem(d, lang === "id" ? "0. Ringkasan" : "0. Overview") : docItem(d);

  const gettingStartedChildren = [
    install ? `<li><a class="sidebar-doc-link sidebar-sub-link${currentDoc && currentDoc.slug === "install" ? " active" : ""}" href="${escapeHtml(hrefFor(install))}">1.1 Installation</a></li>` : "",
    helloWorld ? `<li><a class="sidebar-doc-link sidebar-sub-link${currentDoc && currentDoc.slug === "hello-world" ? " active" : ""}" href="${escapeHtml(hrefFor(helloWorld))}">1.2 Hello World</a></li>` : ""
  ]
    .filter(Boolean)
    .join("\n");

  return `<div class="docs-shell">
    <aside class="docs-sidebar">
      <ul class="sidebar-doc-list">
        ${docItem(introduction)}
        ${docItem(guide)}
        <li class="sidebar-group">
          <details class="sidebar-group-details" open>
            <summary class="sidebar-group-title">1. Getting Started</summary>
            <ul class="sidebar-sub-list">
              ${gettingStartedChildren}
            </ul>
          </details>
        </li>
        <li class="sidebar-group">
          <details class="sidebar-group-details" open>
            <summary class="sidebar-group-title">2. ${escapeHtml(fundamentals ? fundamentals.title : "Language Fundamentals")}</summary>
            <ul class="sidebar-sub-list">
              ${sectionItems(fundamentals)}
            </ul>
          </details>
        </li>
        <li class="sidebar-group">
          <details class="sidebar-group-details" open>
            <summary class="sidebar-group-title">3. ${escapeHtml(advanced ? advanced.title : "Advanced")}</summary>
            <ul class="sidebar-sub-list">
              ${sectionItems(advanced)}
            </ul>
          </details>
        </li>
        ${specDocs.length ? `<li class="sidebar-group">
          <details class="sidebar-group-details" open>
            <summary class="sidebar-group-title">${escapeHtml(specGroupTitle)}</summary>
            <ul class="sidebar-sub-list">
              ${specDocs.map((d) => specItem(d)).join("\n")}
            </ul>
          </details>
        </li>` : ""}
        ${others.length ? `<li class="sidebar-group"><div class="sidebar-group-title">More</div><ul class="sidebar-sub-list">${others.map((d) => docItem(d)).join("\n")}</ul></li>` : ""}
      </ul>
    </aside>
    <article class="docs-article">
      <div class="md-body">
        ${currentDoc.htmlContent}
      </div>
    </article>
  </div>`;
}

function loadDocs(lang) {
  const sourceDir = lang === "en" ? path.join(DOCS_DIR, "en") : DOCS_DIR;
  if (!fs.existsSync(sourceDir)) return [];

  const priorityOrder = [
    "introduction.md",
    "panduan.md",
    "docs-v0.0.1.md",
    "docs-v0.0.2.md",
    "install.md",
    "hello-world.md",
    "diagnostics-and-support-guide.md"
  ];

  const mdFiles = fs
    .readdirSync(sourceDir)
    .filter((f) => f.toLowerCase().endsWith(".md"))
    .sort((a, b) => {
      const ia = priorityOrder.indexOf(a.toLowerCase());
      const ib = priorityOrder.indexOf(b.toLowerCase());
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.localeCompare(b);
    });

  return mdFiles.map((file) => {
    const fullPath = path.join(sourceDir, file);
    const rawFile = fs.readFileSync(fullPath, "utf8");
    const cleanedMd = lang === "id" ? sanitizeHumanMarkdown(rawFile) : rawFile;
    if (cleanedMd !== rawFile) {
      fs.writeFileSync(fullPath, cleanedMd, "utf8");
    }
    const slug = toSlug(file);
    const title = extractTitle(cleanedMd, slug);
    return {
      sourceFile: file,
      slug,
      title,
      sections: extractSections(cleanedMd),
      htmlContent: renderMarkdown(cleanedMd, true, lang),
      htmlContentRoot: renderMarkdown(cleanedMd, false, lang)
    };
  });
}

function normalizeMarkdown(md) {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  const out = [];
  let inFence = false;
  let prev = "none";
  for (const raw of lines) {
    const trimmed = raw.trim();
    if (trimmed.startsWith("```")) {
      inFence = !inFence;
      out.push(raw);
      prev = inFence ? "fence" : "paragraph";
      continue;
    }
    if (inFence) {
      out.push(raw);
      continue;
    }
    if (!trimmed) {
      out.push(raw);
      prev = "none";
      continue;
    }
    if (
      /^#{1,4}\s+/.test(trimmed) ||
      /^\|/.test(trimmed) ||
      /^>/.test(trimmed) ||
      /^(-{3,}|\*{3,})$/.test(trimmed) ||
      /^<a\s+id=/.test(trimmed) ||
      trimmed.startsWith("<!--")
    ) {
      out.push(raw);
      prev = "none";
      continue;
    }
    if (/^([-*]|\d+\.)\s+/.test(trimmed)) {
      out.push(raw);
      prev = "list";
      continue;
    }
    if (prev === "list" || prev === "paragraph") {
      let j = out.length - 1;
      while (j >= 0 && !out[j].trim()) j--;
      if (j >= 0) {
        out[j] = out[j].replace(/\s+$/, "") + " " + trimmed;
        continue;
      }
    }
    out.push(raw);
    prev = "paragraph";
  }
  return out.join("\n");
}

function renderDevlogPageLayout({ devlog, lang }) {
  const ui = UI[lang] || UI.en;
  const sidebarItems = devlog.sections
    .map(
      (section) =>
        `<li><a class="sidebar-doc-link" href="#${escapeHtml(section.id)}">${escapeHtml(section.title)}</a></li>`
    )
    .join("\n");
  return `<div class="docs-shell">
    <aside class="docs-sidebar">
      <div class="sidebar-section-title">${ui.devlogSidebar}</div>
      <ul class="sidebar-doc-list">
        ${sidebarItems}
      </ul>
    </aside>
    <article class="docs-article">
      <div class="md-body">
        ${devlog.htmlContent}
      </div>
    </article>
  </div>`;
}

function loadDevlog(lang) {
  const file = path.join(CONTENT_DIR, lang === "id" ? "devlog.id.md" : "devlog.md");
  if (!fs.existsSync(file)) return null;
  const md = fs.readFileSync(file, "utf8");
  const sections = [...md.matchAll(/^##\s+(.+)$/gm)].map((m) => ({
    title: m[1].trim().replace(/`/g, ""),
    id: slugifyHeading(m[1].trim())
  }));
  return {
    title: "DevLog",
    sections,
    htmlContent: renderMarkdown(normalizeMarkdown(md), false, lang)
  };
}

const DEVLOG_MONTHS = {
  january: 0,
  januari: 0,
  february: 1,
  februari: 1,
  march: 2,
  maret: 2,
  april: 3,
  may: 4,
  mei: 4,
  june: 5,
  juni: 5,
  july: 6,
  juli: 6,
  august: 7,
  agustus: 7,
  september: 8,
  october: 9,
  oktober: 9,
  november: 10,
  december: 11,
  desember: 11
};

function parseDevlogDate(label) {
  let day;
  let monthName;
  let year;
  let match = label.match(/^([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})$/);
  if (match) {
    monthName = match[1];
    day = Number(match[2]);
    year = Number(match[3]);
  } else {
    match = label.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);
    if (!match) return null;
    day = Number(match[1]);
    monthName = match[2];
    year = Number(match[3]);
  }
  const month = DEVLOG_MONTHS[monthName.toLowerCase()];
  if (month === undefined) return null;
  const date = new Date(Date.UTC(year, month, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month || date.getUTCDate() !== day) {
    return null;
  }
  return date;
}

function publicUrl(relativePath) {
  const base = (process.env.SITE_URL || "").replace(/\/+$/, "");
  const cleanPath = String(relativePath).replace(/^\/+/, "");
  return base ? `${base}/${cleanPath}` : cleanPath;
}

function escapeXml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function parseDevlogFeedItems(md, lang) {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  const items = [];
  let release = "";
  let current = null;

  const flush = () => {
    if (!current) return;
    const body = current.lines.join("\n").trim();
    if (!body) return;
    items.push({
      release,
      dateLabel: current.dateLabel,
      date: current.date,
      anchor: slugifyHeading(current.dateLabel),
      html: renderMarkdown(body, false, lang)
    });
  };

  for (const line of lines) {
    let match = line.match(/^##\s+(.+)$/);
    if (match) {
      flush();
      current = null;
      release = match[1].trim().replace(/`/g, "");
      continue;
    }
    match = line.match(/^###\s+(.+)$/);
    if (match) {
      flush();
      current = null;
      const dateLabel = match[1].trim();
      const date = parseDevlogDate(dateLabel);
      if (date) current = { dateLabel, date, lines: [] };
      continue;
    }
    if (current) current.lines.push(line);
  }
  flush();
  return items;
}

function renderDevlogFeed(lang) {
  const file = path.join(CONTENT_DIR, lang === "id" ? "devlog.id.md" : "devlog.md");
  if (!fs.existsSync(file)) return null;
  const md = fs.readFileSync(file, "utf8");
  const items = parseDevlogFeedItems(md, lang);
  const s = langSuffix(lang);
  const feedFile = `feed${s}.xml`;
  const devlogPath = `devlog${s}.html`;
  const title = lang === "id" ? "DevLog Gear-X" : "Gear-X DevLog";
  const description =
    lang === "id"
      ? "Catatan perubahan bahasa dan compiler Gear-X dari waktu ke waktu."
      : "A record of changes to the Gear-X language and compiler over time.";

  const itemXml = items
    .map((item) => {
      const href = `${devlogPath}#${item.anchor}`;
      const guid = `gearx-devlog-${lang}-${slugifyHeading(item.release)}-${item.date
        .toISOString()
        .slice(0, 10)}`;
      return `    <item>
      <title>${escapeXml(`${item.release} — ${item.dateLabel}`)}</title>
      <link>${escapeXml(publicUrl(href))}</link>
      <guid isPermaLink="false">${escapeXml(guid)}</guid>
      <pubDate>${item.date.toUTCString()}</pubDate>
      <description>${escapeXml(item.html.trim())}</description>
    </item>`;
    })
    .join("\n");

  const lastBuildDate = items.length ? `    <lastBuildDate>${items[0].date.toUTCString()}</lastBuildDate>\n` : "";
  const itemsBlock = itemXml ? `${itemXml}\n` : "";

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(title)}</title>
    <link>${escapeXml(publicUrl(devlogPath))}</link>
    <atom:link href="${escapeXml(publicUrl(feedFile))}" rel="self" type="application/rss+xml"/>
    <description>${escapeXml(description)}</description>
    <language>${lang}</language>
${lastBuildDate}    <generator>gearx-web-v2</generator>
${itemsBlock}  </channel>
</rss>
`;
}

function buildFeeds() {
  for (const lang of ["en", "id"]) {
    const xml = renderDevlogFeed(lang);
    if (xml) fs.writeFileSync(path.join(ROOT_DIR, `feed${langSuffix(lang)}.xml`), xml, "utf8");
  }
}

function buildAll() {
  if (!fs.existsSync(DOCS_DIR)) {
    fs.mkdirSync(DOCS_DIR, { recursive: true });
  }

  for (const lang of ["en", "id"]) {
    const docsList = loadDocs(lang);
    if (!docsList.length) continue;
    const s = langSuffix(lang);

    // 1. Write /docs/<slug><suffix>.html
    docsList.forEach((doc) => {
      const pageHtml = wrapDocument({
        title: doc.title,
        prefix: "../",
        activeNav: doc.slug === "install" ? "install" : "docs",
        bodyHtml: renderDocsPageLayout({
          docsList,
          currentDoc: doc,
          isInsideDocsDir: true,
          lang
        }),
        lang,
        mainClass: "site-main--docs"
      });

      fs.writeFileSync(path.join(DOCS_DIR, `${doc.slug}${s}.html`), pageHtml, "utf8");
    });

    if (lang === "en") {
      const manifest = docsList.map((d) => ({
        source: `/docs/en/${d.sourceFile}`,
        slug: d.slug,
        url: `/docs/${d.slug}.html`,
        title: d.title
      }));
      fs.writeFileSync(path.join(DOCS_DIR, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n", "utf8");
    }

    // 2. Write /docs<suffix>.html and /docs/index<suffix>.html
    const defaultDoc =
      docsList.find((d) => d.slug === "introduction") ||
      docsList.find((d) => d.slug === "panduan") ||
      docsList[0];
    if (defaultDoc) {
      const rootDocsHtml = wrapDocument({
        title: defaultDoc.title,
        prefix: "",
        activeNav: "docs",
        bodyHtml: renderDocsPageLayout({
          docsList,
          currentDoc: { ...defaultDoc, htmlContent: defaultDoc.htmlContentRoot },
          isInsideDocsDir: false,
          lang
        }),
        lang,
        mainClass: "site-main--docs"
      });
      fs.writeFileSync(path.join(ROOT_DIR, `docs${s}.html`), rootDocsHtml, "utf8");

      const subDocsIndexHtml = wrapDocument({
        title: defaultDoc.title,
        prefix: "../",
        activeNav: "docs",
        bodyHtml: renderDocsPageLayout({
          docsList,
          currentDoc: defaultDoc,
          isInsideDocsDir: true,
          lang
        }),
        lang,
        mainClass: "site-main--docs"
      });
      fs.writeFileSync(path.join(DOCS_DIR, `index${s}.html`), subDocsIndexHtml, "utf8");
    }

    // 3. Write /install<suffix>.html
    const installDoc = docsList.find((d) => d.slug === "install") || defaultDoc;
    if (installDoc) {
      const installHtml = wrapDocument({
        title: installDoc.title,
        prefix: "",
        activeNav: "install",
        bodyHtml: `<article class="docs-article"><div class="md-body">${installDoc.htmlContentRoot}</div></article>`,
        lang
      });
      fs.writeFileSync(path.join(ROOT_DIR, `install${s}.html`), installHtml, "utf8");
    }

    // 4. Write /support<suffix>.html as the support-links page.
    const supportChannels = [
      { key: "github", label: "GitHub" },
      { key: "patreon", label: "Patreon" },
      { key: "kofi", label: "Ko-fi" },
      { key: "trakteer", label: "Trakteer" },
      { key: "btc", label: "BTC" }
    ].map((channel) => ({ ...channel, href: SITE_LINKS[channel.key] || "" }));
    const supportPage =
      lang === "id"
        ? {
            title: "Dukungan",
            heading: "Dukung Gear-X",
            body: "Jadilah kontributor dan sponsor untuk membantu Gear-X berkembang. Anda bisa berkontribusi lewat GitHub atau kanal di bawah ini.",
            pending: "Segera",
            pendingTitle: "Tautan belum tersedia",
            actionsLabel: "Cara mendukung Gear-X"
          }
        : {
            title: "Support",
            heading: "Support Gear-X",
            body: "Become a contributor and sponsor to help Gear-X grow. You can contribute through GitHub or the channels below.",
            pending: "Soon",
            pendingTitle: "Link not available yet",
            actionsLabel: "Ways to support Gear-X"
          };
    const supportButtons = supportChannels
      .map((channel) => {
        if (channel.href) {
          return `<a class="support-btn support-btn--${channel.key}" href="${escapeHtml(channel.href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(channel.label)}</a>`;
        }
        return `<span class="support-btn support-btn--${channel.key} support-btn--pending" aria-disabled="true" title="${escapeHtml(supportPage.pendingTitle)}">${escapeHtml(channel.label)}<small>${escapeHtml(supportPage.pending)}</small></span>`;
      })
      .join("\n");
    const supportHtml = wrapDocument({
      title: supportPage.title,
      prefix: "",
      activeNav: "support",
      bodyHtml: `<article class="docs-article"><div class="md-body"><h1 id="support">${escapeHtml(supportPage.heading)}</h1><p>${escapeHtml(supportPage.body)}</p><div class="support-actions" aria-label="${escapeHtml(supportPage.actionsLabel)}">${supportButtons}</div></div></article>`,
      lang
    });
    fs.writeFileSync(path.join(ROOT_DIR, `support${s}.html`), supportHtml, "utf8");

    // 5. Write blank pages for Community and Blog, and the DevLog changelog
    ["community", "blog"].forEach((pageKey) => {
      const title = pageKey.charAt(0).toUpperCase() + pageKey.slice(1);
      const blankHtml = wrapDocument({
        title,
        prefix: "",
        activeNav: pageKey,
        bodyHtml: `<div class="blank-canvas"></div>`,
        lang
      });
      fs.writeFileSync(path.join(ROOT_DIR, `${pageKey}${s}.html`), blankHtml, "utf8");
    });

    const devlog = loadDevlog(lang);
    if (devlog) {
      const devlogHtml = wrapDocument({
        title: devlog.title,
        prefix: "",
        activeNav: "devlog",
        bodyHtml: renderDevlogPageLayout({ devlog, lang }),
        lang,
        mainClass: "site-main--docs"
      });
      fs.writeFileSync(path.join(ROOT_DIR, `devlog${s}.html`), devlogHtml, "utf8");
    }
  }

  // 6. Generate the bilingual homepage from its shared content dictionary.
  buildFeeds();
  buildHome();

  const enDocs = loadDocs("en");
  console.log(`[gearx-web-v2] Selesai men-generate ${enDocs.length} dokumen per bahasa (en/id).`);
}

function buildHome() {
  const { renderHome } = require("./home-template");
  fs.writeFileSync(path.join(ROOT_DIR, "index.html"), renderHome("en"), "utf8");
  fs.writeFileSync(path.join(ROOT_DIR, "index.id.html"), renderHome("id"), "utf8");
}

if (require.main === module) {
  if (process.argv.includes("--home")) buildHome();
  else buildAll();
}
module.exports = { buildAll, buildHome, renderMarkdown, renderDevlogFeed, sanitizeHumanMarkdown };
