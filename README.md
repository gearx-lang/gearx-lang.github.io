# Gear-X Website

The official website for **Gear-X**, a general-purpose systems programming language designed to be auditable. This project hosts the landing page, documentation portal, and supporting pages for the language and its `rotor` compiler.

## About the Site

- **Bilingual:** Full English and Indonesian versions of the landing page and documentation.
- **Static and fast:** Pages are generated as plain HTML, CSS, and JavaScript, with no client-side framework.
- **Documentation portal:** Guides, language fundamentals, complete language specification, diagnostics, and support material with sidebar navigation.
- **Landing page:** Language overview, code examples, generated output, byte-level hex output, and a light/dark-friendly responsive layout.
- **Developer log:** Changelog pages with RSS feeds for both languages.
- **Community pages:** Support, community, and blog sections.

## Built with JavaScript

The site is built with JavaScript on both sides:

- A Node.js static site generator turns Markdown documents into HTML pages, navigation, anchors, and manifests.
- A shared browser-side highlighter formats Gear-X, TOML, Bash, and EBNF code blocks.
- Code snippets include copy buttons that copy the original source, while output and plain-text blocks stay untouched.
- Client-side scripts handle language switching, homepage examples, and small interface interactions.
- A GitHub Actions workflow checks and builds the site for deployment.

## Project Layout

- `index.html`, `index.id.html` — English and Indonesian landing pages.
- `docs/` — generated documentation pages and Markdown sources.
- `assets/` — stylesheets, logos, scripts, and example data.
- `content/` — developer log entries and related source content.
- `build.js` — static site generator.
- `site-links.js` — single source for external links such as GitHub.
- `server.js` — local preview server.
- `tests/` — parser, highlighter, feed, and browser checks.
- `.github/workflows/` — continuous integration configuration.

## Project Status

Gear-X is early pre-alpha software. The language, compiler, standard library, and this website will continue to change, and there is no backward compatibility guarantee before 1.0. The site documents the current `rotor` release and the evolving v0.1 language specification draft.

> Do not use Gear-X in production or for security-critical systems yet.
