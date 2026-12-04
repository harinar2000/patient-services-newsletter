import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const DEFAULT_SITE_URL = "https://harinar2000.github.io/patient-services-newsletter";

export const SECTIONS = [
  "Patient Services Hubs",
  "Copay Programs",
  "Patient Assistance Programs",
  "Specialty Pharmacy",
  "Prescribe-to-Fill",
  "Direct-to-Patient",
  "Policy & Regulation",
];

export const SEGMENTS = ["Specialty", "Primary Care", "Oncology", "Direct-to-Patient"];

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const ISSUE_KEYS = new Set(["$schema", "date", "title", "summary", "sections"]);
const SECTION_KEYS = new Set(["name", "items"]);
const ITEM_KEYS = new Set(["headline", "source", "url", "published", "segments", "summary", "why_it_matters"]);
const FILE_NAME = /^(\d{4}-\d{2}-\d{2})\.json$/;

export function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function xmlEscape(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function fail(file, message) {
  throw new Error(`${file}: ${message}`);
}

function isIsoDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export function formatDate(iso) {
  const [year, month, day] = iso.split("-").map(Number);
  return `${MONTHS[month - 1]} ${day}, ${year}`;
}

function rfc822(iso) {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return `${DAYS[date.getUTCDay()]}, ${String(day).padStart(2, "0")} ${MONTHS_SHORT[month - 1]} ${year} 00:00:00 GMT`;
}

function rfc822Now() {
  const now = new Date();
  return `${DAYS[now.getUTCDay()]}, ${String(now.getUTCDate()).padStart(2, "0")} ${MONTHS_SHORT[now.getUTCMonth()]} ${now.getUTCFullYear()} ${String(now.getUTCHours()).padStart(2, "0")}:${String(now.getUTCMinutes()).padStart(2, "0")}:${String(now.getUTCSeconds()).padStart(2, "0")} GMT`;
}

function assertKeys(value, allowed, file, where) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    fail(file, `${where} must be an object`);
  }
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) fail(file, `${where} has unknown field "${key}"`);
  }
}

function asString(value, file, where) {
  if (typeof value !== "string") fail(file, `${where} must be a string`);
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");
}

function oneLine(value, file, where, max) {
  const text = asString(value, file, where).replace(/\s+/g, " ").trim();
  if (!text) fail(file, `${where} cannot be empty`);
  if (text.length > max) fail(file, `${where} is longer than ${max} characters`);
  return text;
}

function bodyText(value, file, where, max) {
  const normalized = asString(value, file, where)
    .replace(/\r\n/g, "\n")
    .split(/\n\s*\n/)
    .map((part) => part.replace(/[ \t]*\n[ \t]*/g, " ").replace(/[ \t]+/g, " ").trim())
    .filter(Boolean)
    .join("\n\n");
  if (!normalized) fail(file, `${where} cannot be empty`);
  if (normalized.length > max) fail(file, `${where} is longer than ${max} characters`);
  return normalized;
}

function normalizeUrl(value, file, where) {
  const text = oneLine(value, file, where, 2000);
  let url;
  try {
    url = new URL(text);
  } catch {
    fail(file, `${where} must be an http(s) URL`);
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    fail(file, `${where} must be an http(s) URL`);
  }
  if (url.username || url.password) fail(file, `${where} must not include credentials`);
  if (!url.hostname) fail(file, `${where} must include a host`);
  return url.href;
}

function normalizeIssue(data, fileName, fileDate) {
  assertKeys(data, ISSUE_KEYS, fileName, "issue");
  if (data.$schema !== undefined && typeof data.$schema !== "string") {
    fail(fileName, "$schema must be a string");
  }
  if (!isIsoDate(data.date)) fail(fileName, "date must be a real YYYY-MM-DD date");
  if (data.date !== fileDate) {
    fail(fileName, `date "${data.date}" must match the file name`);
  }
  const title = oneLine(data.title, fileName, "title", 500);
  const summary = bodyText(data.summary, fileName, "summary", 20000);
  if (!Array.isArray(data.sections)) fail(fileName, "sections must be an array");

  const seenSections = new Set();
  const sections = data.sections.map((section, sectionIndex) => {
    const where = `sections[${sectionIndex}]`;
    assertKeys(section, SECTION_KEYS, fileName, where);
    if (!SECTIONS.includes(section.name)) {
      fail(fileName, `${where}.name must be one of: ${SECTIONS.join(", ")}`);
    }
    if (seenSections.has(section.name)) fail(fileName, `${where}.name duplicates "${section.name}"`);
    seenSections.add(section.name);
    if (!Array.isArray(section.items)) fail(fileName, `${where}.items must be an array`);

    const items = section.items.map((item, itemIndex) => {
      const itemWhere = `${where}.items[${itemIndex}]`;
      assertKeys(item, ITEM_KEYS, fileName, itemWhere);
      if (!Array.isArray(item.segments) || item.segments.length === 0) {
        fail(fileName, `${itemWhere}.segments must list at least one segment`);
      }
      const seen = new Set();
      const segments = item.segments.map((segment) => {
        if (!SEGMENTS.includes(segment)) {
          fail(fileName, `${itemWhere}.segments must be one of: ${SEGMENTS.join(", ")}`);
        }
        if (seen.has(segment)) fail(fileName, `${itemWhere}.segments duplicates "${segment}"`);
        seen.add(segment);
        return segment;
      });
      if (!isIsoDate(item.published)) {
        fail(fileName, `${itemWhere}.published must be a real YYYY-MM-DD date`);
      }
      return {
        headline: oneLine(item.headline, fileName, `${itemWhere}.headline`, 500),
        source: oneLine(item.source, fileName, `${itemWhere}.source`, 300),
        url: normalizeUrl(item.url, fileName, `${itemWhere}.url`),
        published: item.published,
        segments,
        summary: bodyText(item.summary, fileName, `${itemWhere}.summary`, 20000),
        why_it_matters: bodyText(item.why_it_matters, fileName, `${itemWhere}.why_it_matters`, 8000),
      };
    });

    return { name: section.name, items };
  });

  return { date: data.date, title, summary, sections };
}

export function loadIssues(issuesDir) {
  if (!fs.existsSync(issuesDir)) return [];
  const issues = [];
  for (const entry of fs.readdirSync(issuesDir, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith(".json")) continue;
    const match = FILE_NAME.exec(entry.name);
    if (!match) fail(entry.name, "issue files must be named YYYY-MM-DD.json");
    let raw = fs.readFileSync(path.join(issuesDir, entry.name), "utf8");
    if (raw.charCodeAt(0) === 0xfeff) raw = raw.slice(1);
    let data;
    try {
      data = JSON.parse(raw);
    } catch (error) {
      fail(entry.name, error.message);
    }
    issues.push(normalizeIssue(data, entry.name, match[1]));
  }
  issues.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  return issues;
}

function countItems(issue) {
  return issue.sections.reduce((total, section) => total + section.items.length, 0);
}

function countLabel(count, singular) {
  return `${count} ${singular}${count === 1 ? "" : "s"}`;
}

function paragraphs(text) {
  return text.split(/\n\n/).filter(Boolean);
}

function renderParagraphs(text) {
  return paragraphs(text).map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("\n");
}

function slug(name) {
  return name.replaceAll("&", " and ").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function metaDescription(text) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= 180) return clean;
  const cut = clean.slice(0, 177);
  const space = cut.lastIndexOf(" ");
  return `${cut.slice(0, space > 100 ? space : 177)}...`;
}

const EXTERNAL_ICON = `<svg class="external-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M5 3.5h7.5V11" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M12.5 3.5 3.5 12.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`;

function prefixFor(depth) {
  return depth === 0 ? "" : "../".repeat(depth);
}

function homeHref(prefix) {
  return prefix === "" ? "./" : prefix;
}

function renderCard(sectionName, item) {
  const segments = item.segments.map((segment) => `<li>${escapeHtml(segment)}</li>`).join("");
  return `<article class="card" data-card data-section="${escapeHtml(sectionName)}" data-segments="${escapeHtml(item.segments.join("|"))}">
  <h3 class="card-title"><a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.headline)}<span class="sr-only"> (opens in a new tab)</span>${EXTERNAL_ICON}</a></h3>
  <p class="byline"><span class="source"><span class="sr-only">Source: </span>${escapeHtml(item.source)}</span><span aria-hidden="true"> · </span><time datetime="${item.published}"><span class="sr-only">Published </span>${formatDate(item.published)}</time></p>
  <ul class="segments" aria-label="Segments">${segments}</ul>
  <div class="summary">${renderParagraphs(item.summary)}</div>
  <div class="why"><h4>Why it matters</h4>${renderParagraphs(item.why_it_matters)}</div>
</article>`;
}

function renderFilters(issue) {
  const segmentButtons = [`<button type="button" class="filter-chip" data-filter-segment="all" aria-pressed="true">All</button>`]
    .concat(SEGMENTS.map((segment) => `<button type="button" class="filter-chip" data-filter-segment="${escapeHtml(segment)}" aria-pressed="false">${escapeHtml(segment)}</button>`))
    .join("\n");
  const sectionButtons = [`<button type="button" class="filter-chip" data-filter-section="all" aria-pressed="true">All</button>`]
    .concat(issue.sections.map((section) => `<button type="button" class="filter-chip" data-filter-section="${escapeHtml(section.name)}" aria-pressed="false">${escapeHtml(section.name)}</button>`))
    .join("\n");
  return `<div class="filters" data-filters hidden>
  <fieldset>
    <legend>Segment</legend>
    <div class="chip-row">${segmentButtons}</div>
  </fieldset>
  <fieldset>
    <legend>Section</legend>
    <div class="chip-row">${sectionButtons}</div>
  </fieldset>
</div>`;
}

function renderIssueBody(issue, issues, { prefix, isHome }) {
  const items = countItems(issue);
  const latest = issues[0]?.date === issue.date;
  const index = issues.findIndex((candidate) => candidate.date === issue.date);
  const newer = index > 0 ? issues[index - 1] : null;
  const older = issues[index + 1] || null;
  const jumps = issue.sections.length
    ? `<nav class="jump" aria-label="Sections in this issue" data-jump-nav>
    ${issue.sections.map((section) => `<a href="#${slug(section.name)}" data-jump data-section="${escapeHtml(section.name)}">${escapeHtml(section.name)}</a>`).join("\n")}
  </nav>`
    : "";
  const sections = issue.sections.map((section) => {
    const cards = section.items.length
      ? section.items.map((item) => renderCard(section.name, item)).join("\n")
      : `<p class="empty-section">Nothing in this section this week.</p>`;
    return `<section class="topic" id="${slug(section.name)}" data-section-group data-section-name="${escapeHtml(section.name)}">
  <div class="topic-heading"><h2>${escapeHtml(section.name)}</h2><p class="count">${countLabel(section.items.length, "item")}</p></div>
  <div class="cards">${cards}</div>
</section>`;
  }).join("\n");
  const pagerLink = (other, label) => `<a class="pager-link" href="${prefix}issue/${other.date}/"><span>${label}</span><strong>${escapeHtml(formatDate(other.date))}</strong><span>${escapeHtml(other.title)}</span></a>`;
  const pager = newer || older
    ? `<nav class="pager" aria-label="Other issues">${older ? pagerLink(older, "Older") : "<span></span>"}${newer ? pagerLink(newer, "Newer") : "<span></span>"}</nav>`
    : "";

  return `<article data-issue>
  <p class="kicker"><time datetime="${issue.date}">${formatDate(issue.date)}</time> <span class="pill">${latest ? "Latest issue" : "Past issue"}</span></p>
  <h1>${escapeHtml(issue.title)}</h1>
  <p class="issue-stats">${countLabel(issue.sections.length, "section")} · ${countLabel(items, "item")}</p>
  ${isHome ? `<p class="permanent"><a href="${prefix}issue/${issue.date}/">Permanent link</a></p>` : ""}
  ${!isHome && !latest ? `<p class="permanent"><a href="${homeHref(prefix)}">Latest issue</a></p>` : ""}
  <section class="editors-note"><h2>Editor's note</h2>${renderParagraphs(issue.summary)}</section>
  ${jumps}
  ${items ? renderFilters(issue) : ""}
  <p class="result-count" data-filter-status role="status">${countLabel(items, "item")}</p>
  ${sections}
  ${items ? "" : `<p class="empty-copy">No items in this issue.</p>`}
  ${items ? `<p class="filter-empty" data-filter-empty hidden>No items match these filters. <button type="button" data-clear-filters>Clear filters</button></p>` : ""}
  ${pager}
</article>`;
}

function renderArchive(issues) {
  if (!issues.length) {
    return `<h1>Archive</h1><p class="lede">No issues have been published yet.</p><p><a href="../">Latest issue</a></p>`;
  }
  const entries = issues.map((issue, index) => `<article class="archive-entry">
  <p class="archive-kicker"><time datetime="${issue.date}">${formatDate(issue.date)}</time>${index === 0 ? `<span class="pill">Latest</span>` : ""}</p>
  <h2><a class="archive-link" href="../issue/${issue.date}/">${escapeHtml(issue.title)}</a></h2>
  <p class="archive-summary">${escapeHtml(paragraphs(issue.summary)[0])}</p>
  <p class="archive-meta">${countLabel(issue.sections.length, "section")} · ${countLabel(countItems(issue), "item")}</p>
</article>`).join("\n");
  return `<h1>Archive</h1><p class="lede">${countLabel(issues.length, "issue")}, newest first.</p><div class="archive-list">${entries}</div>`;
}

function renderEmpty() {
  return `<p class="kicker">Weekly briefing</p>
  <h1>No issues published yet</h1>
  <p class="lede empty-copy">The first Patient Services Newsletter will appear here. Each week covers hubs, copay and patient assistance programs, specialty pharmacy, prescribe-to-fill, direct-to-patient, and policy.</p>
  <p><a href="archive/">Archive</a></p>`;
}

function pageShell({ title, description, prefix, active, canonical, feedUrl, body, extraHead = "", baseHref = "" }) {
  const home = homeHref(prefix);
  const current = (id) => (active === id ? ` aria-current="page"` : "");
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#0e4f4a">
${baseHref ? `<base href="${escapeHtml(baseHref)}">` : ""}
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description)}">
${canonical ? `<link rel="canonical" href="${escapeHtml(canonical)}">` : ""}
<link rel="alternate" type="application/rss+xml" title="Patient Services Newsletter" href="${escapeHtml(feedUrl)}">
<link rel="icon" href="${prefix}favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${prefix}styles.css">
${extraHead}
<script src="${prefix}site.js" defer></script>
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>
<header class="masthead">
  <div class="wrap masthead-inner">
    <a class="brand" href="${home}">
      <span class="brand-eyebrow">Weekly briefing</span>
      <span class="brand-title">Patient Services Newsletter</span>
    </a>
    <nav class="nav" aria-label="Primary">
      <a href="${home}"${current("latest")}>Latest</a>
      <a href="${prefix}archive/"${current("archive")}>Archive</a>
      <a href="${prefix}feed.xml">RSS</a>
    </nav>
  </div>
  <div class="wrap"><div class="rule" aria-hidden="true"></div><p class="tagline">Hubs, affordability programs, specialty pharmacy, prescribe-to-fill, direct-to-patient, and policy.</p></div>
</header>
<main id="main" class="wrap">
${body}
</main>
<footer class="site-footer">
  <div class="wrap">
    <p>A weekly briefing for patient services, access, and pharmacy teams.</p>
    <p>Headlines open the original source. <a href="${prefix}feed.xml">Subscribe with RSS</a>.</p>
  </div>
</footer>
</body>
</html>
`;
}

function renderFeed(issues, siteUrl) {
  const items = issues.map((issue) => {
    const link = `${siteUrl}/issue/${issue.date}/`;
    const description = [issue.summary]
      .concat(issue.sections.filter((section) => section.items.length).map((section) => `${section.name}: ${section.items.map((item) => item.headline).join("; ")}`))
      .join("\n\n");
    const categories = issue.sections.map((section) => `<category>${xmlEscape(section.name)}</category>`).join("");
    return `    <item>
      <title>${xmlEscape(issue.title)}</title>
      <link>${xmlEscape(link)}</link>
      <guid isPermaLink="true">${xmlEscape(link)}</guid>
      <pubDate>${rfc822(issue.date)}</pubDate>
      <description>${xmlEscape(description)}</description>
      ${categories}
    </item>`;
  }).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Patient Services Newsletter</title>
    <link>${xmlEscape(siteUrl)}/</link>
    <atom:link href="${xmlEscape(siteUrl)}/feed.xml" rel="self" type="application/rss+xml"/>
    <description>A weekly briefing on patient services hubs, affordability programs, specialty pharmacy, prescribe-to-fill, direct-to-patient, and policy.</description>
    <language>en-us</language>
    <lastBuildDate>${issues[0] ? rfc822(issues[0].date) : rfc822Now()}</lastBuildDate>
${items}
  </channel>
</rss>
`;
}

function normalizeSiteUrl(siteUrl) {
  const trimmed = String(siteUrl || "").trim();
  if (!trimmed) return DEFAULT_SITE_URL;
  let url;
  try {
    url = new URL(trimmed);
  } catch {
    throw new Error(`SITE_URL is not a valid URL: ${siteUrl}`);
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("SITE_URL must be http(s)");
  return (url.origin + url.pathname).replace(/\/+$/, "");
}

function assertSafeOutDir(outDir) {
  const resolved = path.resolve(outDir);
  const forbidden = [repoRoot, path.join(repoRoot, "issues"), path.join(repoRoot, "src"), path.join(repoRoot, "scripts"), path.join(repoRoot, ".git")];
  if (forbidden.includes(resolved)) throw new Error(`Refusing to write site output to ${resolved}`);
  return resolved;
}

function writeFile(outDir, relativePath, contents) {
  const destination = path.join(outDir, relativePath);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.writeFileSync(destination, contents);
}

export function buildSite(options) {
  const issuesDir = path.resolve(options.issuesDir);
  const outDir = assertSafeOutDir(options.outDir);
  const siteUrl = normalizeSiteUrl(options.siteUrl || DEFAULT_SITE_URL);
  const issues = loadIssues(issuesDir);
  const description = "A weekly briefing for patient services teams covering hubs, copay and assistance programs, specialty pharmacy, prescribe-to-fill, direct-to-patient, and policy.";

  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });
  for (const asset of ["styles.css", "site.js", "favicon.svg"]) {
    fs.copyFileSync(path.join(repoRoot, "src", asset), path.join(outDir, asset));
  }

  const homeBody = issues.length
    ? renderIssueBody(issues[0], issues, { prefix: "", isHome: true })
    : renderEmpty();
  const homeTitle = issues.length ? `${issues[0].title} · Patient Services Newsletter` : "Patient Services Newsletter";
  const homeDescription = issues.length ? metaDescription(issues[0].summary) : description;
  const feedUrl = `${siteUrl}/feed.xml`;
  writeFile(outDir, "index.html", pageShell({
    title: homeTitle,
    description: homeDescription,
    prefix: "",
    active: "latest",
    canonical: `${siteUrl}/`,
    feedUrl,
    body: homeBody,
  }));

  writeFile(outDir, "archive/index.html", pageShell({
    title: "Archive · Patient Services Newsletter",
    description: "Every Patient Services Newsletter issue, newest first.",
    prefix: "../",
    active: "archive",
    canonical: `${siteUrl}/archive/`,
    feedUrl,
    body: renderArchive(issues),
  }));

  for (const issue of issues) {
    const index = issues.findIndex((candidate) => candidate.date === issue.date);
    const newer = index > 0 ? issues[index - 1] : null;
    const older = issues[index + 1] || null;
    const extra = [
      newer ? `<link rel="next" href="${siteUrl}/issue/${newer.date}/">` : "",
      older ? `<link rel="prev" href="${siteUrl}/issue/${older.date}/">` : "",
    ].filter(Boolean).join("\n");
    writeFile(outDir, `issue/${issue.date}/index.html`, pageShell({
      title: `${issue.title} · Patient Services Newsletter`,
      description: metaDescription(issue.summary),
      prefix: "../../",
      active: "",
      canonical: `${siteUrl}/issue/${issue.date}/`,
      feedUrl,
      body: renderIssueBody(issue, issues, { prefix: "../../", isHome: false }),
      extraHead: extra,
    }));
  }

  writeFile(outDir, "feed.xml", renderFeed(issues, siteUrl));
  writeFile(outDir, "404.html", pageShell({
    title: "Page not found · Patient Services Newsletter",
    description: "That page is not in the Patient Services Newsletter.",
    prefix: "",
    active: "",
    canonical: "",
    feedUrl,
    baseHref: `${siteUrl}/`,
    extraHead: `<meta name="robots" content="noindex">`,
    body: `<h1>Page not found</h1><p class="lede">That page is not in the newsletter.</p><p><a href="./">Latest issue</a> · <a href="archive/">Archive</a></p>`,
  }));

  return { issues, outDir, siteUrl };
}

const invokedDirectly = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (invokedDirectly) {
  try {
    const result = buildSite({
      issuesDir: path.resolve(process.env.ISSUES_DIR || path.join(repoRoot, "issues")),
      outDir: path.resolve(process.env.OUT_DIR || path.join(repoRoot, "dist")),
      siteUrl: process.env.SITE_URL || DEFAULT_SITE_URL,
    });
    console.log(`Built ${result.issues.length} issue(s), latest ${result.issues[0]?.date ?? "none"}, into ${result.outDir}`);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
