(function () {
  "use strict";
  const header = document.querySelector(".site-header");
  if (header) {
    const syncHeaderHeight = () => {
      document.documentElement.style.setProperty("--site-header-height", header.offsetHeight + "px");
    };
    syncHeaderHeight();
    window.addEventListener("resize", syncHeaderHeight);
    if (window.ResizeObserver) new ResizeObserver(syncHeaderHeight).observe(header);
  }
  const control = document.querySelector(".language-control");
  if (!control) return;
  const currentLanguage = /\.id\.html$/i.test(location.pathname) ? "id" : "en";

  function counterpart(pathname, target) {
    const isId = /\.id\.html$/i.test(pathname);
    if (target === "id") return isId ? pathname : pathname.replace(/\.html$/i, ".id.html");
    return isId ? pathname.replace(/\.id\.html$/i, ".html") : pathname;
  }

  let saved = null;
  try { saved = localStorage.getItem("gearx-language"); } catch (_) { /* Storage is optional. */ }
  if ((saved === "en" || saved === "id") && saved !== currentLanguage) {
    window.location.replace(counterpart(location.pathname, saved) + location.search + location.hash);
    return;
  }

  const label = document.createElement("label");
  label.htmlFor = "site-language";
  label.textContent = currentLanguage === "id" ? "Bahasa" : "Language";
  const selector = document.createElement("select");
  selector.id = "site-language";
  for (const [value, name] of [["id", "Bahasa Indonesia"], ["en", "English"]]) {
    const option = document.createElement("option");
    option.value = value;
    option.lang = value;
    option.textContent = name;
    selector.append(option);
  }
  selector.value = currentLanguage;
  selector.addEventListener("change", () => {
    const target = counterpart(location.pathname, selector.value);
    try { localStorage.setItem("gearx-language", selector.value); } catch (_) { /* Storage is optional. */ }
    if (target !== location.pathname) {
      window.location.href = target + location.search + location.hash;
    }
  });
  control.append(label, selector);
  control.hidden = false;
})();
