/* ==========================================================================
   GEAR-X WEB v2 — 4 Sample Code Tabs + Output + Hex + ASM
   ========================================================================== */

(function () {
  "use strict";

  var EXAMPLES = [
    {
      tab: "1. Hallo World",
      code: [
        "use std;",
        "",
        "pub fn main() -> void ? std.IoE {",
        "    std.print(\"hello, gear-x\\n\")?;",
        "    return;",
        "}"
      ].join("\n"),
      stdout: "hello, gear-x",
      hex: "00000000: 68 65 6c 6c 6f 2c 20 67 65 61 72 2d 78 0a        hello, gear-x.",
      asm: [
        "00000000000012e0 <gx_app_4main_4main>:",
        "    12e0: f3 0f 1e fa           endbr64",
        "    12e4: 55                    push   rbp",
        "    12e5: 48 89 e5              mov    rbp,rsp",
        "    12e8: 48 8d 3d 15 0d 00 00  lea    rdi,[rip+0xd15]   # \"hello, gear-x\\n\"",
        "    12ef: be 0e 00 00 00        mov    esi,0xe",
        "    12f4: e8 56 ff ff ff        call   124f <gx_std_print>",
        "    12f9: 5d                    pop    rbp",
        "    12fa: c3                    ret"
      ].join("\n")
    },
    {
      tab: "2. Struct",
      code: [
        "use std;",
        "",
        "pub type Counter struct {",
        "    value: u32,",
        "}",
        "",
        "Inject: Counter {",
        "    pub fn new() -> Counter {",
        "        return Counter { value: 0 };",
        "    }",
        "",
        "    pub fn get(self: lend) -> u32 {",
        "        return self.value;",
        "    }",
        "",
        "    pub fn bump(self: lend mut) -> void ? ArithE {",
        "        self.value = (self.value +? 1)?;",
        "    }",
        "}",
        "",
        "pub fn main() -> void ? std.IoE {",
        "    var c = Counter.new();",
        "    const r1: u32 = match mut c.bump() { ok(_) => c.get(), err(_) => 0 };",
        "    const r2: u32 = match mut c.bump() { ok(_) => c.get(), err(_) => 0 };",
        "    std.print_uint(widen(r1))?;",
        "    std.print(\" \")?;",
        "    std.print_uint(widen(r2))?;",
        "    std.print(\"\\n\")?;",
        "}"
      ].join("\n"),
      stdout: "1 2",
      hex: "00000000: 31 20 32 0a                                      1 2.",
      asm: [
        "0000000000001316 <gx_probe_4main_7Counter_3get>:",
        "    1316: f3 0f 1e fa           endbr64",
        "    131a: 55                    push   rbp",
        "    131b: 48 89 e5              mov    rbp,rsp",
        "    131e: 48 89 7d f8           mov    QWORD PTR [rbp-0x8],rdi",
        "    1322: 48 8b 45 f8           mov    rax,QWORD PTR [rbp-0x8]",
        "    1326: 8b 00                 mov    eax,DWORD PTR [rax]",
        "    1328: 5d                    pop    rbp",
        "    1329: c3                    ret"
      ].join("\n")
    },
    {
      tab: "3. Error Handling",
      code: [
        "use std;",
        "",
        "fn step(x: u8) -> u8 ? ArithE {",
        "    const y: u8 = (x +? 100)?;",
        "    return y *? 2;",
        "}",
        "",
        "pub fn main() -> void ? std.IoE {",
        "    const a: u8 = match step(20) {",
        "        ok(v)  => v,",
        "        err(_) => 0,",
        "    };",
        "    const b: u8 = match step(200) {",
        "        ok(v)  => v,",
        "        err(_) => 99,",
        "    };",
        "    std.print_uint(widen(a))?;",
        "    std.print(\" \")?;",
        "    std.print_uint(widen(b))?;",
        "    std.print(\"\\n\")?;",
        "}"
      ].join("\n"),
      stdout: "240 99",
      hex: "00000000: 32 34 30 20 39 39 0a                             240 99.",
      asm: [
        "0000000000001307 <gx_probe_4main_4step>:",
        "    1307: f3 0f 1e fa           endbr64",
        "    130b: 55                    push   rbp",
        "    130c: 48 89 e5              mov    rbp,rsp",
        "    130f: 48 83 ec 20           sub    rsp,0x20",
        "    1324: ba ff 00 00 00        mov    edx,0xff",
        "    1329: be 64 00 00 00        mov    esi,0x64",
        "    132e: e8 7a ff ff ff        call   12ad <gx_rt_chk_add_u>",
        "    1333: 85 c0                 test   eax,eax",
        "    1335: 75 1e                 jne    1355 <gx_probe_4main_4step+0x4e>"
      ].join("\n")
    },
    {
      tab: "4. Aritmatika Lengkap",
      code: [
        "use std;",
        "",
        "fn checked_add(a: u8, b: u8) -> u8 ? ArithE {",
        "    return a +? b;",
        "}",
        "",
        "pub fn main() -> void ? std.IoE {",
        "    const bit: u1 = 1;",
        "    const sensor: u12 = 4095;      // batas maksimum 12-bit",
        "    const wrap_u8: u8 = 255 +% 1;  // wrapping: 0",
        "    const sat_u8: u8  = 250 +| 20; // saturating: 255",
        "    const chk_u8: u8  = match checked_add(250, 20) {",
        "        ok(v)  => v,",
        "        err(_) => 88,",
        "    };",
        "    std.print_uint(widen(bit))?;     std.print(\" \")?;",
        "    std.print_uint(widen(sensor))?;  std.print(\" \")?;",
        "    std.print_uint(widen(wrap_u8))?; std.print(\" \")?;",
        "    std.print_uint(widen(sat_u8))?;  std.print(\" \")?;",
        "    std.print_uint(widen(chk_u8))?;  std.print(\"\\n\")?;",
        "}"
      ].join("\n"),
      stdout: "1 4095 0 255 88",
      hex: "00000000: 31 20 34 30 39 35 20 30 20 32 35 35 20 38 38 0a  1 4095 0 255 88.",
      asm: [
        "0000000000001340 <gx_probe_4main_4main>:",
        "    1340: c6 45 ef 01           mov    BYTE PTR [rbp-0x11],0x1",
        "    1344: 66 c7 45 f0 ff 0f     mov    WORD PTR [rbp-0x10],0xfff",
        "    134a: be 01 00 00 00        mov    esi,0x1",
        "    134f: bf ff 00 00 00        mov    edi,0xff",
        "    1354: e8 12 ff ff ff        call   126b <gx_rt_wrap_add_u>",
        "    1359: 88 45 f2              mov    BYTE PTR [rbp-0xe],al",
        "    135c: be 14 00 00 00        mov    esi,0x14",
        "    1361: bf fa 00 00 00        mov    edi,0xfa",
        "    1366: e8 25 ff ff ff        call   1290 <gx_rt_sat_add_u>"
      ].join("\n")
    },
    {
      tab: "5. Referensi Field Terpisah",
      code: [
        "use std;",
        "",
        "pub type Pair struct {",
        "    pub left: u64,",
        "    pub right: u64,",
        "}",
        "",
        "// Dua field berbeda dari struct yang sama boleh direferensikan",
        "// sebagai 'lend mut' secara bersamaan tanpa konflik:",
        "fn mix_fields(a: lend mut u64, b: lend mut u64) -> void {",
        "    a = a +% 10;",
        "    b = b +% a;",
        "}",
        "",
        "pub fn main() -> void ? std.IoE {",
        "    var p = Pair { left: 5, right: 20 };",
        "    mix_fields(lend mut p.left, lend mut p.right);",
        "    std.print_uint(p.left)?;  std.print(\" \")?;",
        "    std.print_uint(p.right)?; std.print(\"\\n\")?;",
        "}"
      ].join("\n"),
      stdout: "15 35",
      hex: "00000000: 31 35 20 33 35 0a                                15 35.",
      asm: [
        "00000000000012c0 <gx_probe_4main_10mix_fields>:",
        "    12c0: f3 0f 1e fa           endbr64",
        "    12c4: 48 8b 07              mov    rax,QWORD PTR [rdi]",
        "    12c7: 48 83 c0 0a           add    rax,0xa",
        "    12cb: 48 89 07              mov    QWORD PTR [rdi],rax",
        "    12ce: 48 01 06              add    QWORD PTR [rsi],rax",
        "    12d1: c3                    ret"
      ].join("\n")
    },
    {
      tab: "6. Enum, Inject, & immune",
      code: [
        "use std;",
        "",
        "pub type State enum { Idle, Busy, Fault }",
        "",
        "Inject: State {",
        "    pub fn code(self: lend) -> u32 {",
        "        return match self {",
        "            Idle  => 10,",
        "            Busy  => 20,",
        "            Fault => 99,",
        "        };",
        "    }",
        "",
        "    pub fn step(self: lend mut) -> void {",
        "        self = match self {",
        "            Idle  => State.Busy,",
        "            Busy  => State.Idle,",
        "            Fault => State.Fault,",
        "        };",
        "    }",
        "}",
        "",
        "pub immune BOOT: State = State.Idle;",
        "",
        "pub fn main() -> void ? std.IoE {",
        "    var s = BOOT;",
        "    const c0 = BOOT.code();",
        "    mut s.step();",
        "    std.print_uint(widen(c0))?;       std.print(\" \")?;",
        "    std.print_uint(widen(s.code()))?; std.print(\" \")?;",
        "    std.print_bool(s == State.Busy)?; std.print(\"\\n\")?;",
        "}"
      ].join("\n"),
      stdout: "10 20 true",
      hex: "00000000: 31 30 20 32 30 20 74 72 75 65 0a                 10 20 true.",
      asm: [
        "0000000000001270 <gx_probe_4main_5State_4step>:",
        "    1270: f3 0f 1e fa           endbr64",
        "    1274: 8b 07                 mov    eax,DWORD PTR [rdi]",
        "    1276: 83 f8 01              cmp    eax,0x1",
        "    1279: 74 0d                 je     1288",
        "    127b: 83 f8 02              cmp    eax,0x2",
        "    127e: 75 07                 jne    1287",
        "    1280: c7 07 01 00 00 00     mov    DWORD PTR [rdi],0x1",
        "    1287: c3                    ret",
        "    1288: c7 07 02 00 00 00     mov    DWORD PTR [rdi],0x2",
        "    128e: c3                    ret"
      ].join("\n")
    },
    {
      tab: "7. Indeks Terbukti (u2)",
      code: [
        "use std;",
        "",
        "pub type Slot struct { pub val: u64 }",
        "",
        "Inject: Slot {",
        "    pub fn add(self: lend mut, d: u64) -> void {",
        "        self.val = self.val +% d;",
        "    }",
        "}",
        "",
        "pub fn main() -> void ? std.IoE {",
        "    // Array panjang 4 diakses dengan indeks bertipe u2 (rentang 0..3).",
        "    // Compiler membuktikan indeks tidak mungkin keluar batas saat kompilasi!",
        "    var table: [4]Slot = [",
        "        Slot { val: 10 }, Slot { val: 20 },",
        "        Slot { val: 30 }, Slot { val: 40 },",
        "    ];",
        "    const idx: u2 = 2;",
        "    mut table[idx].add(7);",
        "    std.print_uint(table[0].val)?;   std.print(\" \")?;",
        "    std.print_uint(table[idx].val)?; std.print(\"\\n\")?;",
        "}"
      ].join("\n"),
      stdout: "10 37",
      hex: "00000000: 31 30 20 33 37 0a                                10 37.",
      asm: [
        "00000000000012a0 <gx_probe_4main_4Slot_3add>:",
        "    12a0: f3 0f 1e fa           endbr64",
        "    12a4: 48 01 37              add    QWORD PTR [rdi],rsi",
        "    12a7: c3                    ret",
        "; Akses table[idx] langsung ke alamat tanpa cabang bounds-check runtime"
      ].join("\n")
    },
    {
      tab: "8. Konversi widen, narrow, wrap, bitcast",
      code: [
        "use std;",
        "",
        "fn to_u8(x: u16) -> u8 ? ArithE {",
        "    return narrow(x); // gagal dengan ArithE bila x > 255",
        "}",
        "",
        "pub fn main() -> void ? std.IoE {",
        "    const small: u8 = 200;",
        "    const wide: u16 = widen(small) +% 100; // 300 (aman diperlebar)",
        "    const cut: u8   = wrap(wide);         // 300 mod 256 = 44",
        "    const safe: u8  = match to_u8(wide) {",
        "        ok(v)  => v,",
        "        err(_) => 255,",
        "    };",
        "    std.print_uint(widen(wide))?; std.print(\" \")?;",
        "    std.print_uint(widen(cut))?;  std.print(\" \")?;",
        "    std.print_uint(widen(safe))?; std.print(\"\\n\")?;",
        "}"
      ].join("\n"),
      stdout: "300 44 255",
      hex: "00000000: 33 30 30 20 34 34 20 32 35 35 0a                 300 44 255.",
      asm: [
        "00000000000012b0 <gx_probe_4main_5to_u8>:",
        "    12b0: f3 0f 1e fa           endbr64",
        "    12b4: 0f b7 ff              movzx  edi,di",
        "    12b7: be ff 00 00 00        mov    esi,0xff",
        "    12bc: e8 8f ff ff ff        call   1250 <gx_rt_narrow_u>",
        "    12c1: c3                    ret"
      ].join("\n")
    }
  ];

  function escapeHtml(str) {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function highlightGex(code) {
    if (window.GearXHighlight && window.GearXHighlight.highlightGex) {
      return window.GearXHighlight.highlightGex(code);
    }
    return escapeHtml(code);
  }

  function initShowcase() {
    var container = document.getElementById("gx-showcase");
    if (!container) return;

    var tabsEl = document.getElementById("gx-showcase-tabs");
    var codeEl = document.getElementById("gx-showcase-code");
    var outEl = document.getElementById("gx-showcase-output");
    var hexEl = document.getElementById("gx-showcase-hex");
    var asmEl = document.getElementById("gx-showcase-asm");
    var activeIdx = 0;

    function render() {
      var item = EXAMPLES[activeIdx];
      tabsEl.innerHTML = EXAMPLES.map(function (ex, i) {
        return (
          '<button type="button" class="showcase-tab' +
          (i === activeIdx ? " active" : "") +
          '" data-ex-idx="' +
          i +
          '">' +
          escapeHtml(ex.tab) +
          "</button>"
        );
      }).join("");

      codeEl.innerHTML = highlightGex(item.code);
      if (outEl) outEl.textContent = item.stdout;
      if (hexEl) hexEl.textContent = item.hex;
      if (asmEl) asmEl.textContent = item.asm;
    }

    tabsEl.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-ex-idx]");
      if (!btn) return;
      activeIdx = parseInt(btn.getAttribute("data-ex-idx"), 10) || 0;
      render();
    });

    render();
  }

  function initStickyOffsets() {
    function sync() {
      var root = document.documentElement;
      var header = document.querySelector(".site-header");
      var notice = document.querySelector(".site-notice");
      if (header) {
        root.style.setProperty("--site-header-height", Math.round(header.getBoundingClientRect().height) + "px");
      }
      if (notice) {
        root.style.setProperty("--site-notice-height", Math.round(notice.getBoundingClientRect().height) + "px");
      }
    }

    sync();
    window.addEventListener("resize", sync);
    window.addEventListener("load", sync);
    if (window.ResizeObserver) {
      var observer = new ResizeObserver(sync);
      var header = document.querySelector(".site-header");
      var notice = document.querySelector(".site-notice");
      if (header) observer.observe(header);
      if (notice) observer.observe(notice);
    }
  }

  function initDocsScrollSpy() {
    var sidebar = document.querySelector(".site-main--docs .docs-sidebar");
    var article = document.querySelector(".site-main--docs .docs-article");
    if (!sidebar || !article) return;

    var sectionLinks = [];
    var entries = [];
    var currentLink = null;

    sidebar.querySelectorAll("a.sidebar-doc-link[href*='#']").forEach(function (link) {
      var url;
      try {
        url = new URL(link.getAttribute("href"), window.location.href);
      } catch (e) {
        return;
      }
      if (url.pathname !== window.location.pathname || !url.hash || url.hash === "#") return;

      var id;
      try {
        id = decodeURIComponent(url.hash.slice(1));
      } catch (e) {
        return;
      }
      var target = document.getElementById(id);
      if (!target || !article.contains(target)) return;

      sectionLinks.push(link);
      entries.push({ link: link, target: target });
    });

    if (!entries.length) return;

    entries.sort(function (a, b) {
      return a.target.compareDocumentPosition(b.target) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
    });

    function setActive(entry) {
      var nextLink = entry ? entry.link : null;
      if (nextLink === currentLink) return;

      sectionLinks.forEach(function (link) {
        link.classList.remove("active");
      });
      if (nextLink) nextLink.classList.add("active");
      currentLink = nextLink;
    }

    function update() {
      var header = document.querySelector(".site-header");
      var notice = document.querySelector(".site-notice");
      var threshold = (header ? header.getBoundingClientRect().height : 0) + (notice ? notice.getBoundingClientRect().height : 0) + 24;
      var active = null;

      for (var i = 0; i < entries.length; i++) {
        if (entries[i].target.getBoundingClientRect().top <= threshold) {
          active = entries[i];
        } else {
          break;
        }
      }

      var doc = document.documentElement;
      if (window.innerHeight + window.scrollY >= doc.scrollHeight - 2) {
        active = entries[entries.length - 1];
      }

      setActive(active);
    }

    var ticking = false;
    function schedule() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        ticking = false;
        update();
      });
    }

    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("hashchange", schedule);
    window.addEventListener("load", schedule);
    schedule();
  }

  function initArticleHighlighting() {
    if (!window.GearXHighlight) return;
    if (window.GearXHighlight.highlightAll) window.GearXHighlight.highlightAll(document);
    if (window.GearXHighlight.addCopyButtons) window.GearXHighlight.addCopyButtons(document);
  }

  document.addEventListener("DOMContentLoaded", function () {
    initStickyOffsets();
    initShowcase();
    initDocsScrollSpy();
    initArticleHighlighting();
  });
})();
