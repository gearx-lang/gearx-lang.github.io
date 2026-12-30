const messages = require("./assets/home-content");
const examples = require("./assets/home-examples");
const SITE_LINKS = require("./site-links");
const { renderSiteNotice } = require("./site-notice");
const escape = value => String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function renderHome(language = "en") {
  const dictionary = messages[language] || messages.en;
  const text = (key, tag = "span", attrs = "") => `<${tag} data-i18n="${key}" ${attrs}>${escape(dictionary[key])}</${tag}>`;
  const image = (file, key, cls = "") => `<img class="${cls}" src="assets/${file}.png" data-i18n-alt="${key}" alt="${escape(dictionary[key])}">`;
  const suffix = language === "id" ? ".id" : "";
  const nav = keys => keys.map(key => text(key, "a", `class="nav-link" href="${key}${suffix}.html"`)).join("\n");
  const first = examples[0];
  return `<!DOCTYPE html>
<html lang="${language}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  ${text("title", "title")}
  <meta name="description" data-i18n-content="description" content="${escape(dictionary.description)}">
  <link rel="icon" type="image/png" href="assets/gearx-logo-white.png">
  <link rel="alternate" type="application/rss+xml" title="${language === "id" ? "DevLog Gear-X RSS" : "Gear-X DevLog RSS"}" href="feed${suffix}.xml">
  <link rel="stylesheet" href="assets/style.css">
  <link rel="stylesheet" href="assets/home.css">
</head>
<body>
  ${text("skip", "a", 'class="skip-link" href="#main"')}
  <header class="site-header">
    <div class="header-inner">
      <nav class="center-nav" data-i18n-aria-label="nav" aria-label="${dictionary.nav}">
        <div class="nav-group">${nav(["install", "docs", "support"])}</div>
        <a class="brand-center" href="index${suffix}.html" data-i18n-aria-label="home" aria-label="${dictionary.home}">
          <span class="brand-wordmark">Gear-X</span>
        </a>
        <div class="nav-group">${nav(["community", "blog", "devlog"])}</div>
      </nav>
      <div class="language-control" hidden></div>
      <noscript><p><a href="index.html" lang="en">English</a> | <a href="index.id.html" lang="id">Bahasa Indonesia</a></p></noscript>
    </div>
  </header>
  ${renderSiteNotice(language)}
  <main class="site-main" id="main">
    <section class="hero-grid">
      <div class="hero-left">
        ${text("heading", "h1", 'class="hero-title"')}
        <div class="hero-tagline">${text("tagline", "p")}${text("audience", "p")}</div>
        <p data-i18n="intro" class="hero-lead">${dictionary.intro}</p>
        <section class="language-principle" aria-labelledby="explicit-heading">
          ${text("explicitTitle", "h2", 'id="explicit-heading"')}
          ${text("explicitIntro", "p")}
          <ul>${["explicitControlFlow", "explicitAllocations", "explicitConversions", "explicitErrors"].map(key => text(key, "li")).join("\n")}</ul>
        </section>
        <section class="language-principle" aria-labelledby="memory-heading">
          <div class="principle-heading">${text("memoryTitle", "h2", 'id="memory-heading"')}${text("planned", "span", 'class="planned-label"')}</div>
          ${text("memoryIntro", "p")}
          <ul>${["memoryOptional", "memoryAllocation", "memoryGc"].map(key => text(key, "li")).join("\n")}</ul>
          ${text("memoryPlan", "p", 'class="plan-note"')}
        </section>
        <div class="release-note">
          ${text("statusTitle", "h2")}${text("scopeBody", "p")}${text("statusBody", "p")}${text("memoryBody", "p")}
        </div>
        <div class="hero-actions">${text("docsAction", "a", `class="btn btn-primary" href="docs${suffix}.html"`)} ${text("installAction", "a", `class="btn" href="install${suffix}.html"`)}</div>
      </div>
      <section class="code-showcase" aria-labelledby="sample-heading">
        ${text("samples", "h2", 'id="sample-heading" class="sample-heading"')}
        <div class="showcase-topbar"><div class="showcase-tabs" id="home-tabs" hidden></div></div>
        <div id="home-example">
          ${text(first.note, "p", 'id="example-note" class="sample-note"')}
          <div class="showcase-code-pane"><pre><code id="home-code" class="language-gex">${escape(first.code)}</code></pre></div>
          <div class="showcase-output-wrap">
            <div class="output-section">${text("output", "h3", 'class="output-label"')}<pre class="output-body" id="home-output">${escape(first.stdout)}</pre></div>
            <div class="output-section">${text("hex", "h3", 'class="output-label"')}<pre class="output-body" id="home-hex">${first.hex}</pre></div>
          </div>
        </div>
        <noscript>
          ${examples.slice(1).map(item => `<section>
            ${text(item.tab, "h3")}
            ${text(item.note, "p")}
            <pre><code>${escape(item.code)}</code></pre>
            ${text("output", "h4")}<pre>${escape(item.stdout)}</pre>
            ${text("hex", "h4")}<pre>${escape(item.hex)}</pre>
          </section>`).join("\n")}
        </noscript>
      </section>
    </section>
    <section class="dive-card" aria-labelledby="dive-heading">
      <div class="dive-inner">
      ${text("diveTitle", "h2", 'id="dive-heading"')}
      <div class="dive-grid">
        <article class="dive-column">
          ${text("diveDocsTitle", "h3")}
          ${text("diveDocsBody", "p")}
          ${text("diveDocsAction", "a", `class="dive-button" href="docs${suffix}.html"`)}
        </article>
        <article class="dive-column">
          ${text("diveContributeTitle", "h3")}
          ${text("diveContributeBody", "p")}
          ${text("diveContributeAction", "a", 'class="dive-button" href="#"')}
        </article>
      </div>
      </div>
    </section>
  </main>
  <footer class="site-footer site-footer--home"><div class="footer-inner">
    <div class="footer-brand">${image("gearx-logo-white", "logoAlt", "footer-logo-img")}${text("footer")}</div>
    <div class="footer-links">${nav(["install", "docs", "support", "community", "blog"])}<a class="footer-rss" href="feed${suffix}.xml" type="application/rss+xml" title="${language === "id" ? "Feed RSS DevLog" : "RSS feed for DevLog"}"><svg class="footer-rss-icon" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false"><path fill="currentColor" d="M6.18 15.64a2.18 2.18 0 1 1 0 4.36 2.18 2.18 0 0 1 0-4.36zM4 4.44A15.56 15.56 0 0 1 19.56 20h-2.83A12.73 12.73 0 0 0 4 7.27zm0 5.66a9.9 9.9 0 0 1 9.9 9.9h-2.83A7.07 7.07 0 0 0 4 12.93z"/></svg>RSS</a></div>
    <section class="footer-social" aria-labelledby="footer-social-title">
      <h2 class="footer-social-title" id="footer-social-title">${text("social")}</h2>
      <a class="footer-social-link" href="${escape(SITE_LINKS.github)}" target="_blank" rel="noopener noreferrer">
        <svg class="footer-social-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2.1c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1.1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.6 1.7.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .3Z"/></svg>
        <span data-i18n="github">${escape(dictionary.github)}</span>
      </a>
    </section>
  </div></footer>
  <script src="assets/highlight.js"></script>
  <script src="assets/home-content.js"></script>
  <script src="assets/home-examples.js"></script>
  <script src="assets/home.js"></script>
</body>
</html>
`.replace(/[ \t]+$/gm, "");
}

module.exports = { renderHome };
