/* Shared syntax highlighter for Gear-X code blocks (docs, DevLog, homepage). */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.GearXHighlight = api;
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this), function () {
  "use strict";

  var GEX_KEYWORDS = {
    fn: true, type: true, struct: true, enum: true, union: true, error: true,
    pub: true, const: true, var: true, immune: true, use: true, test: true,
    return: true, if: true, else: true, match: true, loop: true, while: true,
    for: true, in: true, break: true, continue: true, panic: true,
    lend: true, mut: true, self: true, and: true, or: true, not: true,
    true: true, false: true, surface: true, Inject: true
  };

  var GEX_BUILTINS = {
    widen: true, narrow: true, wrap: true, bitcast: true
  };

  var GEX_OPERATORS = [
    "+%", "+|", "+?", "+~", "-%", "-|", "-?", "-~",
    "*%", "*|", "*?", "*~", "/?", "/~", "%?",
    "==", "!=", "<=", ">=", "<<", ">>", "->", "=>", "..",
    "+", "-", "*", "/", "%", "&", "|", "^", "~", "<", ">", "=", "?", "!"
  ];

  function hasOwn(obj, key) {
    return Object.prototype.hasOwnProperty.call(obj, key);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function span(kind, text) {
    return '<span class="' + kind + '">' + escapeHtml(text) + "</span>";
  }

  function isGexType(word) {
    return /^(?:u(?:[1-9]|[1-5][0-9]|6[0-4])|i(?:8|16|32|64)|usize|f32|f64|bool|void|never)$/.test(word);
  }

  function isTypeName(word) {
    return (/^[A-Z][a-z][A-Za-z0-9_]*$/.test(word) || /^[A-Z]$/.test(word));
  }

  function readString(code, start) {
    var quote = code[start];
    var i = start + 1;
    while (i < code.length) {
      var ch = code[i];
      if (ch === "\\") {
        i += 2;
        continue;
      }
      if (ch === quote) {
        i++;
        break;
      }
      if (ch === "\n") break;
      i++;
    }
    return i;
  }

  function readNumber(code, start) {
    var rest = code.slice(start);
    var hex = rest.match(/^0[xX][0-9A-Fa-f](?:_?[0-9A-Fa-f])*/);
    if (hex) return start + hex[0].length;
    var bin = rest.match(/^0[bB][01](?:_?[01])*/);
    if (bin) return start + bin[0].length;
    var dec = rest.match(/^[0-9](?:_?[0-9])*(?:\.[0-9](?:_?[0-9])*)?(?:[eE][+-]?[0-9](?:_?[0-9])*)?/);
    return start + (dec ? dec[0].length : 1);
  }

  function highlightGex(code) {
    code = String(code || "");
    var out = "";
    var i = 0;
    var n = code.length;

    while (i < n) {
      var ch = code[i];

      if (ch === "\n") {
        out += "\n";
        i++;
        continue;
      }

      if (ch === "/" && code[i + 1] === "/") {
        var commentStart = i;
        while (i < n && code[i] !== "\n") i++;
        out += span("tok-com", code.slice(commentStart, i));
        continue;
      }

      if (ch === '"' || ch === "'") {
        var strEnd = readString(code, i);
        out += span("tok-str", code.slice(i, strEnd));
        i = strEnd;
        continue;
      }

      if (ch >= "0" && ch <= "9") {
        var numEnd = readNumber(code, i);
        out += span("tok-num", code.slice(i, numEnd));
        i = numEnd;
        continue;
      }

      if (/[A-Za-z_]/.test(ch)) {
        var wordStart = i;
        i++;
        while (i < n && /[A-Za-z0-9_]/.test(code[i])) i++;
        var word = code.slice(wordStart, i);
        var next = i;
        while (next < n && (code[next] === " " || code[next] === "\t")) next++;

        if (hasOwn(GEX_KEYWORDS, word) || hasOwn(GEX_BUILTINS, word)) {
          out += span("tok-kw", word);
        } else if (isGexType(word)) {
          out += span("tok-ty", word);
        } else if (code[next] === "(") {
          out += span("tok-fn", word);
        } else if (isTypeName(word)) {
          out += span("tok-ty", word);
        } else {
          out += escapeHtml(word);
        }
        continue;
      }

      if (ch === "#" && code[i + 1] === "[") {
        out += span("tok-attr", "#[");
        i += 2;
        continue;
      }

      var matchedOp = "";
      for (var opIndex = 0; opIndex < GEX_OPERATORS.length; opIndex++) {
        var op = GEX_OPERATORS[opIndex];
        if (code.slice(i, i + op.length) === op) {
          matchedOp = op;
          break;
        }
      }
      if (matchedOp) {
        out += span("tok-op", matchedOp);
        i += matchedOp.length;
        continue;
      }

      out += escapeHtml(ch);
      i++;
    }

    return out;
  }

  function highlightTomlValue(text) {
    var out = "";
    var i = 0;
    while (i < text.length) {
      var ch = text[i];
      if (ch === "#") {
        out += span("tok-com", text.slice(i));
        break;
      }
      if (ch === '"' || ch === "'") {
        var end = readString(text, i);
        out += span("tok-str", text.slice(i, end));
        i = end;
        continue;
      }
      if (/[A-Za-z_]/.test(ch)) {
        var start = i;
        i++;
        while (i < text.length && /[A-Za-z0-9_-]/.test(text[i])) i++;
        var word = text.slice(start, i);
        out += (word === "true" || word === "false") ? span("tok-kw", word) : escapeHtml(word);
        continue;
      }
      if (ch >= "0" && ch <= "9") {
        var numEnd = readNumber(text, i);
        out += span("tok-num", text.slice(i, numEnd));
        i = numEnd;
        continue;
      }
      out += escapeHtml(ch);
      i++;
    }
    return out;
  }

  function highlightToml(code) {
    return String(code || "").split("\n").map(function (line) {
      var comment = line.match(/^(\s*)(#.*)$/);
      if (comment) return escapeHtml(comment[1]) + span("tok-com", comment[2]);
      var section = line.match(/^(\s*)(\[[^\]]+\])(.*)$/);
      if (section) {
        return escapeHtml(section[1]) + span("tok-kw", section[2]) + highlightTomlValue(section[3]);
      }
      var pair = line.match(/^(\s*)([A-Za-z0-9_-]+)(\s*=\s*)(.*)$/);
      if (pair) {
        return escapeHtml(pair[1]) + span("tok-ty", pair[2]) + escapeHtml(pair[3]) + highlightTomlValue(pair[4]);
      }
      return highlightTomlValue(line);
    }).join("\n");
  }

  function highlightBash(code) {
    return String(code || "").split("\n").map(function (line) {
      if (/^\s*#/.test(line)) return span("tok-com", line);
      var out = "";
      var i = 0;
      var commandNext = true;
      while (i < line.length) {
        var ch = line[i];
        if (ch === "#" && (i === 0 || /\s/.test(line[i - 1]))) {
          out += span("tok-com", line.slice(i));
          break;
        }
        if (ch === '"' || ch === "'") {
          var end = readString(line, i);
          out += span("tok-str", line.slice(i, end));
          i = end;
          commandNext = false;
          continue;
        }
        if (/\s/.test(ch)) {
          out += escapeHtml(ch);
          i++;
          continue;
        }
        if (ch === "#") {
          out += escapeHtml(ch);
          i++;
          continue;
        }
        var start = i;
        while (i < line.length && !/\s/.test(line[i]) && line[i] !== '"' && line[i] !== "'") i++;
        var token = line.slice(start, i);
        if (commandNext) {
          out += span("tok-kw", token);
          commandNext = token === "sudo";
        } else if (/^--?[A-Za-z0-9]/.test(token)) {
          out += span("tok-ty", token);
        } else if (token === "|" || token === "&&" || token === "||") {
          out += span("tok-op", token);
        } else {
          out += escapeHtml(token);
        }
      }
      return out;
    }).join("\n");
  }

  function highlightEbnf(code) {
    var state = { inComment: false };
    return String(code || "").split("\n").map(function (line) {
      var out = "";
      var i = 0;
      if (!state.inComment) {
        var rule = line.match(/^(\s*)([A-Za-z_][A-Za-z0-9_]*)(?=\s*=)/);
        if (rule) {
          out += escapeHtml(rule[1]) + span("tok-fn", rule[2]);
          i = rule[0].length;
        }
      }
      while (i < line.length) {
        if (state.inComment) {
          var close = line.indexOf("*)", i);
          if (close < 0) {
            out += span("tok-com", line.slice(i));
            i = line.length;
          } else {
            out += span("tok-com", line.slice(i, close + 2));
            i = close + 2;
            state.inComment = false;
          }
          continue;
        }
        if (line.slice(i, i + 2) === "(*") {
          var end = line.indexOf("*)", i + 2);
          if (end < 0) {
            out += span("tok-com", line.slice(i));
            state.inComment = true;
            i = line.length;
          } else {
            out += span("tok-com", line.slice(i, end + 2));
            i = end + 2;
          }
          continue;
        }
        if (line[i] === '"') {
          var strEnd = readString(line, i);
          out += span("tok-str", line.slice(i, strEnd));
          i = strEnd;
          continue;
        }
        if (/[A-Za-z_]/.test(line[i])) {
          var start = i;
          i++;
          while (i < line.length && /[A-Za-z0-9_]/.test(line[i])) i++;
          out += span("tok-ty", line.slice(start, i));
          continue;
        }
        if (line[i] >= "0" && line[i] <= "9") {
          var numEnd = readNumber(line, i);
          out += span("tok-num", line.slice(i, numEnd));
          i = numEnd;
          continue;
        }
        if ("= | { } [ ] ( ) ; ...".indexOf(line[i]) >= 0 && line[i] !== " ") {
          out += span("tok-op", line[i]);
          i++;
          continue;
        }
        out += escapeHtml(line[i]);
        i++;
      }
      return out;
    }).join("\n");
  }

  function highlight(code, lang) {
    var language = String(lang || "").toLowerCase();
    if (language === "gex" || language === "gearx") return highlightGex(code);
    if (language === "toml") return highlightToml(code);
    if (language === "bash" || language === "sh" || language === "shell") return highlightBash(code);
    if (language === "ebnf") return highlightEbnf(code);
    return escapeHtml(code);
  }

  function languageOf(block) {
    var match = String(block.className || "").match(/(?:^|\s)language-([A-Za-z0-9_+-]+)/);
    return match ? match[1].toLowerCase() : "";
  }

  function highlightElement(block) {
    if (!block || block.getAttribute("data-highlighted") === "true") return;
    var language = languageOf(block);
    if (!language || language === "text" || language === "txt" || language === "plain" || language === "plaintext") {
      block.setAttribute("data-highlighted", "true");
      return;
    }
    block.innerHTML = highlight(block.textContent || "", language);
    block.setAttribute("data-highlighted", "true");
  }

  function highlightAll(scope) {
    var root = scope || document;
    var blocks = root.querySelectorAll("pre code[class*='language-']");
    Array.prototype.forEach.call(blocks, highlightElement);
  }

  var COPY_LABELS = {
    en: { copy: "Copy", copied: "Copied", failed: "Copy failed", aria: "Copy code snippet" },
    id: { copy: "Salin", copied: "Tersalin", failed: "Gagal menyalin", aria: "Salin potongan kode" }
  };

  var COPYABLE_LANGUAGES = {
    gex: true, gearx: true, toml: true, bash: true, sh: true, shell: true, ebnf: true
  };

  function isCopyableLanguage(lang) {
    return hasOwn(COPYABLE_LANGUAGES, String(lang || "").toLowerCase());
  }

  function currentCopyLabels() {
    var lang = "";
    if (typeof document !== "undefined" && document.documentElement) {
      lang = document.documentElement.lang || "";
    }
    return String(lang).toLowerCase().indexOf("id") === 0 ? COPY_LABELS.id : COPY_LABELS.en;
  }

  function legacyCopy(text) {
    return new Promise(function (resolve, reject) {
      if (typeof document === "undefined" || !document.body) {
        reject(new Error("copy unavailable"));
        return;
      }
      var area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.top = "-9999px";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      var ok = false;
      try {
        ok = document.execCommand("copy");
      } catch (err) {
        ok = false;
      }
      document.body.removeChild(area);
      if (ok) resolve();
      else reject(new Error("copy failed"));
    });
  }

  function copyText(text) {
    if (
      typeof navigator !== "undefined" &&
      navigator.clipboard &&
      typeof navigator.clipboard.writeText === "function"
    ) {
      return navigator.clipboard.writeText(text).catch(function () {
        return legacyCopy(text);
      });
    }
    return legacyCopy(text);
  }

  function setCopyLabel(button, label, aria) {
    button.textContent = label;
    if (aria) button.setAttribute("aria-label", aria);
  }

  function bindCopyButton(button, codeEl) {
    if (button.getAttribute("data-copy-bound") === "true") return;
    button.setAttribute("data-copy-bound", "true");
    var resetTimer = null;

    function scheduleReset() {
      if (resetTimer) clearTimeout(resetTimer);
      resetTimer = setTimeout(function () {
        var labels = currentCopyLabels();
        button.disabled = false;
        button.classList.remove("is-copied");
        setCopyLabel(button, labels.copy, labels.aria);
      }, 1600);
    }

    button.addEventListener("click", function () {
      var labels = currentCopyLabels();
      button.disabled = true;
      copyText(codeEl.textContent || "").then(function () {
        button.classList.add("is-copied");
        setCopyLabel(button, labels.copied, labels.copied);
        scheduleReset();
      }, function () {
        button.classList.remove("is-copied");
        setCopyLabel(button, labels.failed, labels.failed);
        scheduleReset();
      });
    });
  }

  function addCopyButtons(scope) {
    if (typeof document === "undefined") return;
    var root = scope || document;
    var blocks = root.querySelectorAll("pre code[class*='language-']");
    Array.prototype.forEach.call(blocks, function (codeEl) {
      if (!isCopyableLanguage(languageOf(codeEl))) return;
      var pre = codeEl.parentNode;
      if (!pre || String(pre.tagName).toUpperCase() !== "PRE") return;

      var wrapper = pre.parentNode;
      if (!wrapper || !wrapper.classList || !wrapper.classList.contains("code-block")) {
        wrapper = document.createElement("div");
        wrapper.className = "code-block";
        pre.parentNode.insertBefore(wrapper, pre);
        wrapper.appendChild(pre);
      }

      var button = null;
      for (var i = 0; i < wrapper.children.length; i++) {
        if (wrapper.children[i].classList && wrapper.children[i].classList.contains("copy-code-btn")) {
          button = wrapper.children[i];
          break;
        }
      }
      if (!button) {
        button = document.createElement("button");
        button.type = "button";
        button.className = "copy-code-btn";
        wrapper.appendChild(button);
        bindCopyButton(button, codeEl);
      }
      if (!button.classList.contains("is-copied") && !button.disabled) {
        var labels = currentCopyLabels();
        setCopyLabel(button, labels.copy, labels.aria);
      }
    });
  }

  return {
    highlight: highlight,
    highlightGex: highlightGex,
    highlightToml: highlightToml,
    highlightBash: highlightBash,
    highlightEbnf: highlightEbnf,
    highlightElement: highlightElement,
    highlightAll: highlightAll,
    isCopyableLanguage: isCopyableLanguage,
    addCopyButtons: addCopyButtons,
    escapeHtml: escapeHtml
  };
});
