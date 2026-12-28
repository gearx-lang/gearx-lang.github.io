const http = require("http");
const fs = require("fs");
const path = require("path");
const { buildAll } = require("./build");

const ROOT_DIR = __dirname;
const DOCS_DIR = path.join(ROOT_DIR, "docs");
const PORT = Number(process.env.PORT || 4173);

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".svg": "image/svg+xml"
};

let debounceTimer = null;
fs.watch(DOCS_DIR, (eventType, filename) => {
  if (!filename || !filename.toLowerCase().endsWith(".md")) return;
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    try {
      console.log(`[watcher] Perubahan terdeteksi pada /docs/${filename}, membangun ulang HTML & slug...`);
      buildAll();
    } catch (err) {
      console.error("[watcher] Gagal membangun ulang:", err);
    }
  }, 120);
});

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
  let relPath = urlPath === "/" ? "/index.html" : urlPath;

  let target = path.join(ROOT_DIR, relPath);
  if (fs.existsSync(target) && fs.statSync(target).isDirectory()) {
    target = path.join(target, "index.html");
  } else if (!fs.existsSync(target) && !path.extname(target)) {
    if (fs.existsSync(target + ".html")) {
      target = target + ".html";
    }
  }

  if (!target.startsWith(ROOT_DIR) || !fs.existsSync(target) || fs.statSync(target).isDirectory()) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("404 Not Found");
    return;
  }

  const ext = path.extname(target).toLowerCase();
  res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
  fs.createReadStream(target).pipe(res);
});

server.listen(PORT, () => {
  console.log(`[gearx-web-v2] Server aktif di http://localhost:${PORT}`);
});
