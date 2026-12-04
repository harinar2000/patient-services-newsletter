import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { DEFAULT_SITE_URL, SECTIONS, SEGMENTS, buildSite, escapeHtml, repoRoot } from "./build.mjs";

function tempDirs() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "psn-"));
  const issuesDir = path.join(root, "issues");
  const outDir = path.join(root, "dist");
  fs.mkdirSync(issuesDir);
  return { issuesDir, outDir };
}

function item(date, headline = `Headline ${date}`) {
  return {
    headline,
    source: "Example Source",
    url: "https://example.com/story?a=1&b=2",
    published: date,
    segments: ["Specialty", "Oncology"],
    summary: "What happened.",
    why_it_matters: "Why it matters to access teams.",
  };
}

function issue(date, title, extras = {}) {
  return {
    date,
    title,
    summary: `Editor note for ${title}.`,
    sections: [
      {
        name: "Copay Programs",
        items: [item(date, `Copay headline ${date}`)],
      },
      {
        name: "Policy & Regulation",
        items: [item(date, `Policy headline ${date}`)],
      },
    ],
    ...extras,
  };
}

function writeIssue(issuesDir, data) {
  fs.writeFileSync(path.join(issuesDir, `${data.date}.json`), JSON.stringify(data));
}

test("schema enums match the builder allowlists", () => {
  const schema = JSON.parse(fs.readFileSync(path.join(repoRoot, "schema/issue.schema.json"), "utf8"));
  assert.deepEqual(schema.$defs.section.properties.name.enum, SECTIONS);
  assert.deepEqual(schema.$defs.item.properties.segments.items.enum, SEGMENTS);
});

test("empty issues directory renders an empty state, archive, and feed", () => {
  const { issuesDir, outDir } = tempDirs();
  fs.writeFileSync(path.join(issuesDir, ".gitkeep"), "");
  fs.writeFileSync(path.join(issuesDir, "README.md"), "not an issue");
  const result = buildSite({ issuesDir, outDir, siteUrl: DEFAULT_SITE_URL });
  assert.equal(result.issues.length, 0);
  const home = fs.readFileSync(path.join(outDir, "index.html"), "utf8");
  const archive = fs.readFileSync(path.join(outDir, "archive/index.html"), "utf8");
  const feed = fs.readFileSync(path.join(outDir, "feed.xml"), "utf8");
  assert.match(home, /No issues published yet/);
  assert.match(archive, /No issues have been published yet/);
  assert.match(feed, /<rss version="2.0"/);
  assert.doesNotMatch(feed, /<item>/);
  assert.equal(fs.existsSync(path.join(outDir, "styles.css")), true);
  assert.match(fs.readFileSync(path.join(outDir, "404.html"), "utf8"), /noindex/);
});

test("issues render newest first with cards, filters, permalinks, and RSS", () => {
  const { issuesDir, outDir } = tempDirs();
  writeIssue(issuesDir, issue("2026-11-27", "Older briefing"));
  writeIssue(issuesDir, issue("2026-12-04", "Newer briefing"));
  buildSite({ issuesDir, outDir, siteUrl: DEFAULT_SITE_URL });

  const home = fs.readFileSync(path.join(outDir, "index.html"), "utf8");
  assert.match(home, /<h1>Newer briefing<\/h1>/);
  assert.doesNotMatch(home, /Copay headline 2026-11-27/);
  assert.match(home, /Older briefing/);
  assert.match(home, /Editor's note/);
  assert.match(home, /Editor note for Newer briefing/);
  assert.match(home, /href="https:\/\/example.com\/story\?a=1&amp;b=2" target="_blank" rel="noopener noreferrer"/);
  assert.match(home, /Why it matters/);
  assert.match(home, /data-filter-segment="Oncology"/);
  assert.match(home, /data-filter-segment="Primary Care"/);
  assert.match(home, /data-filter-segment="Direct-to-Patient"/);
  assert.match(home, /data-filter-section="Policy &amp; Regulation"/);
  assert.match(home, /data-segments="Specialty\|Oncology"/);
  assert.match(home, /href="issue\/2026-12-04\/"/);
  assert.match(home, /href="issue\/2026-11-27\/"/);
  assert.match(home, /<time datetime="2026-12-04">December 4, 2026<\/time>/);

  const archive = fs.readFileSync(path.join(outDir, "archive/index.html"), "utf8");
  assert.ok(archive.indexOf("Newer briefing") < archive.indexOf("Older briefing"));
  assert.match(archive, /href="\.\.\/issue\/2026-12-04\/"/);

  const older = fs.readFileSync(path.join(outDir, "issue/2026-11-27/index.html"), "utf8");
  assert.match(older, /Past issue/);
  assert.match(older, /href="\.\.\/\.\.\/issue\/2026-12-04\/"/);
  assert.match(older, /href="\.\.\/\.\.\/styles\.css"/);

  const feed = fs.readFileSync(path.join(outDir, "feed.xml"), "utf8");
  assert.ok(feed.indexOf("Newer briefing") < feed.indexOf("Older briefing"));
  assert.match(feed, /https:\/\/harinar2000\.github\.io\/patient-services-newsletter\/issue\/2026-12-04\//);
});

test("user content is escaped", () => {
  const { issuesDir, outDir } = tempDirs();
  const malicious = issue("2026-12-04", `<script>alert("x")</script>`);
  malicious.summary = `A & B <tag>\n\nSecond paragraph`;
  malicious.sections[0].items[0].headline = `Tom & Jerry <b>bold</b>`;
  writeIssue(issuesDir, malicious);
  buildSite({ issuesDir, outDir, siteUrl: DEFAULT_SITE_URL });
  const home = fs.readFileSync(path.join(outDir, "index.html"), "utf8");
  assert.equal(home.includes("<script>alert"), false);
  assert.match(home, /&lt;script&gt;alert\(&quot;x&quot;\)&lt;\/script&gt;/);
  assert.match(home, /Tom &amp; Jerry &lt;b&gt;bold&lt;\/b&gt;/);
  assert.match(home, /A &amp; B &lt;tag&gt;/);
  assert.match(home, /Second paragraph/);
});

test("invalid issues fail the build before writing output", () => {
  const cases = [
    ["bad-name.json", issue("2026-12-04", "Title"), /YYYY-MM-DD/],
    ["2026-12-04.json", { ...issue("2026-12-04", "Title"), date: "2026-12-05" }, /must match the file name/],
    ["2026-02-31.json", issue("2026-02-31", "Title"), /real YYYY-MM-DD/],
    ["2026-12-04.json", { ...issue("2026-12-04", "Title"), sections: [{ name: "Not a section", items: [] }] }, /must be one of/],
    ["2026-12-04.json", "{", /JSON/],
  ];
  for (const [name, data, pattern] of cases) {
    const { issuesDir, outDir } = tempDirs();
    fs.writeFileSync(path.join(issuesDir, name), typeof data === "string" ? data : JSON.stringify(data));
    assert.throws(() => buildSite({ issuesDir, outDir, siteUrl: DEFAULT_SITE_URL }), pattern);
    assert.equal(fs.existsSync(outDir), false);
  }

  const { issuesDir, outDir } = tempDirs();
  const badUrl = issue("2026-12-04", "Title");
  badUrl.sections[0].items[0].url = "javascript:alert(1)";
  writeIssue(issuesDir, badUrl);
  assert.throws(() => buildSite({ issuesDir, outDir, siteUrl: DEFAULT_SITE_URL }), /http\(s\) URL/);
});

test("the shipped 2026-12-04 issue renders every section and item", () => {
  const source = JSON.parse(fs.readFileSync(path.join(repoRoot, "issues/2026-12-04.json"), "utf8"));
  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "psn-real-"));
  const result = buildSite({
    issuesDir: path.join(repoRoot, "issues"),
    outDir,
    siteUrl: DEFAULT_SITE_URL,
  });
  assert.equal(result.issues.length, 1);
  assert.equal(result.issues[0].date, "2026-12-04");
  const home = fs.readFileSync(path.join(outDir, "index.html"), "utf8");
  const permalink = fs.readFileSync(path.join(outDir, "issue/2026-12-04/index.html"), "utf8");
  assert.match(home, /Patient Services Newsletter: Week of Dec 4, 2026/);
  assert.match(home, /Latest issue/);
  assert.match(home, /week&#39;s biggest theme/);
  assert.equal((home.match(/data-card /g) || []).length, source.sections.reduce((n, section) => n + section.items.length, 0));
  for (const section of source.sections) {
    assert.ok(home.includes(escapeHtml(section.name)), section.name);
    for (const entry of section.items) {
      assert.ok(home.includes(escapeHtml(entry.headline)), entry.headline);
      assert.ok(home.includes(escapeHtml(entry.url)), entry.url);
      assert.ok(permalink.includes(escapeHtml(entry.headline)), entry.headline);
    }
  }
  assert.match(home, /data-filters hidden/);
  assert.match(fs.readFileSync(path.join(repoRoot, ".github/workflows/pages.yml"), "utf8"), /actions\/deploy-pages@/);
});
