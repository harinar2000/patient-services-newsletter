# Patient Services Newsletter

Weekly briefing for patient services, access, and pharmacy teams. Each issue is one JSON file. Pushing that file to `main` rebuilds the site and deploys it to GitHub Pages.

**Site:** https://harinar2000.github.io/patient-services-newsletter/

The first issue is [`issues/2026-12-04.json`](issues/2026-12-04.json). Editorial research notes live in [`RESEARCH_GUIDE.md`](RESEARCH_GUIDE.md).

## Enable GitHub Pages (one time)

The deploy workflow is already in this repo. A repository admin still has to choose the Pages source. This project's token cannot change that setting (`POST /repos/.../pages` returned **403 Resource not accessible by integration**).

1. Open **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.

After saving, the next push to `main` publishes the site. You can also re-run the **Pages** workflow from the Actions tab (**Run workflow**). Until that source is set, the deploy job will fail and the site URL will 404.

## Add an issue

Adding a week requires **only** a new file. Do not edit the workflow, templates, or any other page.

1. Create `issues/YYYY-MM-DD.json`. The file name is the issue date (the Friday it is published).
2. Use the shape below. `date` must match the file name.
3. Commit that file to `main`.

GitHub Actions reads every `issues/YYYY-MM-DD.json`, rebuilds the home page (latest issue), the archive, a permalink at `/issue/YYYY-MM-DD/`, and `feed.xml`, then deploys with `actions/deploy-pages`.

Do not put other `.json` files in `issues/`. A file that is not named `YYYY-MM-DD.json` fails the build so a draft cannot publish by mistake.

### Example

```json
{
  "date": "2026-12-11",
  "title": "Issue title",
  "summary": "Editor's note for the week.",
  "sections": [
    {
      "name": "Copay Programs",
      "items": [
        {
          "headline": "Headline that links to the source",
          "source": "Publication name",
          "url": "https://example.com/story",
          "published": "2026-12-09",
          "segments": ["Specialty", "Oncology"],
          "summary": "What the source reported.",
          "why_it_matters": "What an access or patient-services lead should take from it."
        }
      ]
    }
  ]
}
```

Optional: `"$schema": "../schema/issue.schema.json"` at the top of the file turns on editor validation. The field is ignored when the site is built.

### Fields

| Field | Notes |
| --- | --- |
| `date` | `YYYY-MM-DD`, same as the file name |
| `title` | Issue title |
| `summary` | Editor's note. A blank line starts a new paragraph. |
| `sections[].name` | One of the names below. Order in the file is the order on the page. A name cannot repeat. |
| `items[].headline` | Linked to `url`, opened in a new tab |
| `items[].source` | Publisher shown on the card |
| `items[].url` | `http` or `https` only |
| `items[].published` | Source publication date, `YYYY-MM-DD` |
| `items[].segments` | One or more of the segments below, no duplicates |
| `items[].summary` | What happened |
| `items[].why_it_matters` | Shown in the "Why it matters" block |

**Sections:** Patient Services Hubs, Copay Programs, Patient Assistance Programs, Specialty Pharmacy, Prescribe-to-Fill, Direct-to-Patient, Policy & Regulation.

**Segments:** Specialty, Primary Care, Oncology, Direct-to-Patient.

Leave a section out when it has no items. An invalid file fails the build and the previous site stays up.

The home page and each permalink include filter chips for those segments and for the sections in that issue. Filters run in the browser and can be combined. They are also stored in the query string (`?segment=Oncology&section=Copay%20Programs`).

## What gets published

| URL | Page |
| --- | --- |
| `/` | Latest issue |
| `/archive/` | Every issue, newest first |
| `/issue/YYYY-MM-DD/` | Permalink for that issue |
| `/feed.xml` | RSS feed |

With no issue files, the home page and archive explain that nothing has been published yet.

## Preview locally

```bash
node --test scripts/test-build.mjs
node scripts/build.mjs
python3 -m http.server -d dist
```

Open http://127.0.0.1:8000/ . The build has no dependencies beyond Node.js 18 or newer.

To preview a draft without committing it:

```bash
mkdir -p /tmp/psn-issues
cp issues/2026-12-04.json /tmp/psn-issues/
ISSUES_DIR=/tmp/psn-issues OUT_DIR=/tmp/psn-dist node scripts/build.mjs
python3 -m http.server -d /tmp/psn-dist
```
