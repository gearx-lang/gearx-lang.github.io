(function () {
  "use strict";
  const messages = window.GearXMessages;
  const examples = window.GearXExamples;
  // Create JavaScript-only controls here so text browsers never see inert inputs.
  const control = document.querySelector(".language-control");
  const label = document.createElement("label");
  label.htmlFor = "site-language";
  label.dataset.i18n = "language";
  const selector = document.createElement("select");
  selector.id = "site-language";
  for (const [value, key] of [["id", "languageId"], ["en", "languageEn"]]) {
    const option = document.createElement("option");
    option.value = value;
    option.lang = value;
    option.dataset.i18n = key;
    selector.append(option);
  }
  control.append(label, selector);
  const tabs = document.getElementById("home-tabs");
  examples.forEach((example, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "showcase-tab";
    button.dataset.example = index;
    button.dataset.i18n = example.tab;
    button.setAttribute("aria-controls", "home-example");
    tabs.append(button);
  });
  let language = "en";
  let active = 0;

  function renderExample() {
    const example = examples[active];
    const note = document.getElementById("example-note");
    note.dataset.i18n = example.note;
    note.textContent = messages[language][example.note];
    const codeEl = document.getElementById("home-code");
    if (window.GearXHighlight && window.GearXHighlight.highlightGex) {
      codeEl.innerHTML = window.GearXHighlight.highlightGex(example.code);
      if (window.GearXHighlight.addCopyButtons) window.GearXHighlight.addCopyButtons(document);
    } else {
      codeEl.textContent = example.code;
    }
    document.getElementById("home-output").textContent = example.stdout;
    document.getElementById("home-hex").textContent = example.hex;
    tabs.querySelectorAll("button").forEach((button, index) => {
      button.classList.toggle("active", index === active);
      button.setAttribute("aria-pressed", String(index === active));
    });
  }

  const pageHrefs = {
    install: "install",
    docs: "docs",
    support: "support",
    community: "community",
    blog: "blog",
    devlog: "devlog",
    docsAction: "docs",
    installAction: "install",
    diveDocsAction: "docs"
  };
  function setLanguage(value) {
    language = Object.hasOwn(messages, value) ? value : "en";
    const dictionary = messages[language];
    const suffix = language === "id" ? ".id" : "";
    document.documentElement.lang = language;
    selector.value = language;
    document.querySelectorAll("[data-i18n]").forEach(node => {
      if (node.dataset.i18n === "intro") node.innerHTML = dictionary.intro;
      else node.textContent = dictionary[node.dataset.i18n];
    });
    document.querySelectorAll("a[data-i18n]").forEach(node => {
      const base = pageHrefs[node.dataset.i18n];
      if (base) node.setAttribute("href", `${base}${suffix}.html`);
    });
    document.querySelectorAll(".brand-center").forEach(node => node.setAttribute("href", `index${suffix}.html`));
    document.querySelectorAll(".footer-rss").forEach(node => node.setAttribute("href", `feed${suffix}.xml`));
    const feedLink = document.querySelector('link[rel="alternate"][type="application/rss+xml"]');
    if (feedLink) feedLink.setAttribute("href", `feed${suffix}.xml`);
    ["alt", "aria-label", "content"].forEach(attribute => {
      document.querySelectorAll(`[data-i18n-${attribute}]`).forEach(node => {
        node.setAttribute(attribute, dictionary[node.getAttribute(`data-i18n-${attribute}`)]);
      });
    });
    renderExample();
  }

  selector.addEventListener("change", () => {
    setLanguage(selector.value);
    try { localStorage.setItem("gearx-language", language); } catch (_) { /* Storage is optional. */ }
  });
  tabs.addEventListener("click", event => {
    const button = event.target.closest("button[data-example]");
    if (!button) return;
    active = Number(button.dataset.example);
    renderExample();
  });
  let saved = "en";
  try { saved = localStorage.getItem("gearx-language") || "en"; } catch (_) { /* Use English. */ }
  if (location.pathname.endsWith("/index.id.html")) saved = "id";
  setLanguage(saved);
  document.querySelector(".language-control").hidden = false;
  tabs.hidden = false;
})();
