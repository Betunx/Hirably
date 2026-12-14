// Post-build: writes a static copy of index.html for pages that need their own link preview.
//
// Why: every URL is served the same index.html (SPA rewrite in vercel.json), and link-preview crawlers such as
// LinkedIn read the HTML without running JavaScript, so they only ever see the homepage's tags. For each page
// below this writes dist/.../<path>/index.html with that page's title, description, canonical, og:* and
// twitter:* tags. Vercel serves a real file before applying the rewrite; the app itself loads exactly as before.
//
// Runs after `ng build` (package.json "build" and vercel.json "buildCommand"). Fails the build if a tag is
// missing from index.html or if the values drift from the page component.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist/hirably/browser');
const SITE = 'https://hirablystaffing.com';

// /mexico-calculator left this list in the 2026-12 redesign: it is now a static page in src/site/mexico-calculator/
// (the home's calculator view, with its own tags), and writing it here would overwrite that page.
// `checks` lists the values that must also appear in `source` (default: title, description and image). Book a call
// sets only its title in code, so only the title is checked; the description and preview image live here.
const PAGES = [
  {
    path: 'contact/book-a-call',
    source: 'src/app/pages/contact-form/contact-form.component.ts',
    title: 'Book a call | Hirably',
    description: 'Book a free 30-minute call with Hirably. Your exact rate is locked in before you interview anyone. Starting at $11/hr, zero recruitment fees.',
    image: `${SITE}/og/hirably-home.jpg`,
    checks: ['title'],
  },
];

const escapeAttr = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const escapeText = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

function replaceOnce(html, pattern, replacement, label) {
  if (!pattern.test(html)) throw new Error(`og-pages: ${label} not found in index.html`);
  return html.replace(pattern, replacement);
}

const meta = (attr, key) => new RegExp(`<meta\\s+${attr}="${key}"\\s+content="[^"]*"\\s*/?>`);

// The Angular shell is app.html (angular.json index.output); index.html at the site root is the new homepage (src/site).
const index = readFileSync(join(DIST, 'app.html'), 'utf8');

for (const page of PAGES) {
  const source = readFileSync(join(ROOT, page.source), 'utf8');
  for (const value of (page.checks || ['title', 'description', 'image']).map(key => page[key])) {
    if (!source.includes(value)) throw new Error(`og-pages: "${value}" is not in ${page.source}; keep the two in sync`);
  }

  const url = `${SITE}/${page.path}`;
  const tags = [
    ['name', 'description', page.description],
    ['property', 'og:url', url],
    ['property', 'og:title', page.title],
    ['property', 'og:description', page.description],
    ['property', 'og:image', page.image],
    ['name', 'twitter:title', page.title],
    ['name', 'twitter:description', page.description],
    ['name', 'twitter:image', page.image],
  ];

  let html = replaceOnce(index, /<title>[^<]*<\/title>/, `<title>${escapeText(page.title)}</title>`, '<title>');
  html = replaceOnce(html, /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${url}">`, 'canonical');
  for (const [attr, key, content] of tags) {
    html = replaceOnce(html, meta(attr, key), `<meta ${attr}="${key}" content="${escapeAttr(content)}">`, key);
  }

  const out = join(DIST, page.path, 'index.html');
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, html);
  console.log(`og-pages: wrote ${page.path}/index.html`);
}
