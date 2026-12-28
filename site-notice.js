const SITE_NOTICE = {
  enabled: true,
  text: {
    en: "THIS SITE IS AN EARLY PREVIEW OF GEAR-X LANG — THE COMPILER IS NOT PUBLISHED YET BECAUSE IT IS STILL IN EARLY DEVELOPMENT",
    id: "SITUS INI HANYA PREVIEW AWAL GEAR-X LANG — COMPILER BELUM DIPUBLIKASIKAN KARENA MASIH DALAM PENGEMBANGAN AWAL"
  }
};

function renderSiteNotice(lang) {
  if (!SITE_NOTICE.enabled) return "";
  const text = SITE_NOTICE.text[lang === "id" ? "id" : "en"];
  return `<div class="site-notice" role="note"><svg class="site-notice-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg><span>${text}</span></div>`;
}

module.exports = { SITE_NOTICE, renderSiteNotice };
