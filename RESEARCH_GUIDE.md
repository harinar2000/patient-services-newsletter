# Patient Services Newsletter: Research Guide

A repeatable playbook for the weekly issue. Audience: Hari Ramachandran (pharma patient services / market access leader).
First issue built with this guide: `issues/2026-12-04.json` / `.md` (builder script: `build_issue_2026-12-04.py`).

## 1. Cadence and window
- Publish on **Friday**. Cover news **published from the previous Friday through today** (7 days).
- If a section has fewer than 2 good items, extend to **14 days** and flag each older item in `why_it_matters` with `[Older item: published N days ago.]`.
- Never include anything older than about 18 days unless it is essential context. If so, mention it inside another item instead of making it its own item.
- Target **15–25 items** in total, with at least 2 per section where possible.

## 2. Sections (use these exact names)
1. Patient Services Hubs: hub vendors and models, BV/BI, PA support, field reimbursement, AI in hub operations
2. Copay Programs: accumulators/maximizers/alternate funding, copay card policy, state bans, court rulings, ERISA suits
3. Patient Assistance Programs: manufacturer PAPs/free drug, independent charitable foundations, OIG advisory opinions, financial navigation
4. Specialty Pharmacy: SP networks, limited distribution, health-system SP, PBM-owned SP, M&A, supply disruptions affecting SP patients
5. Prescribe-to-Fill: e-prescribing, ePA, RTBC/RTPB, fulfillment, adherence, pharmacy access/deserts, telehealth prescribing rules
6. Direct-to-Patient: LillyDirect, NovoCare, PfizerForAll, TrumpRx/MFN cash pricing, manufacturer DTC/DTE platforms, telehealth partners
7. Policy & Regulation: IRA (negotiation, Part D redesign), 340B, CMS rules, PBM reform/transparency, state copay/PBM laws

Segment tags (use one or more on every item): `Specialty`, `Primary Care`, `Oncology`, `Direct-to-Patient`.

## 3. Search queries (run every week; swap in the current month and year)
Use WebSearch first, then **open every candidate with WebFetch** (fall back to `curl` if the fetch times out).

**Hubs**
- `patient services hub benefits verification prior authorization news <Month YYYY>`
- `hub services patient support AI agent launch pharma manufacturers <Month YYYY>`
- `Pharmaceutical Commerce patient access specialty news <Month YYYY>`
- vendor names: `Inizio OR Valeris OR Fuze Health OR AssistRx OR CareMetx OR EVERSANA OR Lash Group OR ConnectiveRx OR IQVIA hub <Month YYYY>`

**Copay**
- `copay accumulator news <Month YYYY>`
- `copay maximizer alternate funding program lawsuit manufacturer <YYYY> <Month>`
- `state law copay accumulator ban signed <YYYY>`
- `SaveOnSP Johnson & Johnson ruling` ; `AbbVie Payer Matrix` (check for merits rulings)
- Georgetown O'Neill litigation tracker: search `litigationtracker.law.georgetown.edu copay accumulator`

**PAP / foundations**
- `patient assistance program foundation news <Month YYYY>`
- `HealthWell Foundation OR "Patient Advocate Foundation" OR TotalAssist OR "Good Days" OR "The Assistance Fund" new fund opens <Month YYYY>`
- `OIG advisory opinion patient assistance copay <YYYY>`
- `oncology patient financial toxicity copay assistance news <Month YYYY>`

**Specialty pharmacy**
- `specialty pharmacy news this week <Month YYYY>`
- `"specialty pharmacy" selected limited distribution network announced <Month YYYY>`
- `Onco360 OR "Biologics by McKesson" OR PANTHERx OR Accredo OR "CVS Specialty" OR "Walgreens Specialty" OR Shields <Month YYYY>`
- `specialty pharmacy acquisition announced <dates>`

**Prescribe-to-fill**
- `Surescripts electronic prior authorization real-time prescription benefit news <Month YYYY>`
- `ePrescribing prior authorization CMS interoperability rule pharmacy drugs <YYYY>`
- `pharmacy deserts pharmacy closures access news <Month YYYY>`
- `DEA telemedicine prescribing rule` (when relevant) ; `Fierce Healthcare pharmacy news <date>`

**Direct-to-patient**
- `LillyDirect OR PfizerForAll OR NovoCare direct-to-patient <Month YYYY>`
- `TrumpRx news <Month YYYY>` ; `most favored nation deal drugmaker announced <Month YYYY>`
- `pharma direct-to-consumer telehealth partnership cash-pay launch <dates>`
- `Fierce Pharma DTC direct-to-patient program <Month YYYY>`

**Policy**
- `340B rebate model news <Month YYYY>`
- `CMS Medicare drug price negotiation news <Month YYYY>`
- `year-end health package PBM reform Congress <Month YYYY>`
- `PBM transparency rule Labor Department` ; `Arkansas PBM pharmacy ownership law Eighth Circuit`
- Weekly check: drugchannels.net (latest posts), AHA News, CMS newsroom

## 4. Preferred sources (in rough priority order)
- **Primary sources:** CMS newsroom, HRSA, HHS-OIG advisory opinions, Federal Register, DEA, congressional press releases, company press releases (PR Newswire, Business Wire, GlobeNewswire, IR sites)
- **Trade press:** Fierce Pharma, Fierce Healthcare, BioPharma Dive, Endpoints, STAT, Pink Sheet (Citeline), AIS Health, MM+M, Pharmaceutical Commerce, AJMC, Managed Healthcare Executive, Specialty Pharmacy Continuum, Pharmacy Times, Becker's, InsideHealthPolicy, BioXconomy
- **Analysts:** Drug Channels (Adam Fein, Bryce Platt), KFF, IQVIA blogs, Health Affairs (Forefront and Scholar)
- **Trade associations:** AHA News, NCPA, PhRMA, PCMA, ASAP, NASP
- **Litigation:** Georgetown O'Neill Health Care Litigation Tracker, CourtListener
- **Avoid or treat with caution:** AI-rewritten aggregators (e.g., diagnosisforward, coinsinsight, wisevoter, grantsights). Cite the original outlet they summarize instead. Also avoid foreign wire rewrites with mismatched dates (e.g., an AKM item dated Dec 4, 2026 that described an Oct 2025 AstraZeneca deal) and SEO explainer sites.

## 5. Editorial rules
1. **Every item must have a working URL you actually opened this run**, plus publisher and publish date (YYYY-MM-DD, taken from the page itself, not from the search snippet).
2. **Never invent** items, quotes, numbers or dates. Every figure must appear on the opened page. If a number comes from a second source, name that source in the summary (e.g., "BioPharma Dive reports…").
3. **Check dates against the content.** Search snippets and aggregators often misdate stories. If the body describes an older event, drop it or use the original date.
4. When a story is a rewrite, **link the primary source** (press release, agency page) or the original trade article.
5. Mark vendor-authored or sponsored content as `[Vendor-authored.]` or `[Sponsored.]` in `why_it_matters`.
6. Summary: 2–3 factual sentences. Why it matters: 1 sentence written for a patient-services/access leader (hub ops, copay budgets, SP network strategy, launch readiness).
7. Prefer U.S. news. Include ex-U.S. only if it affects U.S. access channels.
8. No duplicates. Merge related items (e.g., two parallel lawsuits) into one item.
9. Editor's note: 3–5 sentences covering the week's 3–4 main themes, with no claims beyond what is in the items.
10. Skip pure clinical or approval news unless the story is about access (LD network, hub/copay launch, supply disruption).

## 6. Output format
- `issues/YYYY-MM-DD.json` — schema:
  `{"date","title","summary","sections":[{"name","items":[{"headline","source","url","published","segments":[...],"summary","why_it_matters"}]}]}`
- `issues/YYYY-MM-DD.md` — the same content as readable markdown (generate it from the JSON so the two never diverge; see the builder script).
- Section order: Hubs, Copay, PAP, Specialty Pharmacy, Prescribe-to-Fill, Direct-to-Patient, Policy & Regulation. Leave a section out only if it truly has no items.

## 7. Weekly checklist
- [ ] Run all query groups in §3 and collect about 40 candidates
- [ ] Open each one, check its date and pull facts from the page
- [ ] Drop stale, duplicate, aggregator-only or off-topic items
- [ ] Draft items, tag segments, flag older/vendor items
- [ ] Write the editor's note
- [ ] Generate JSON and MD, then validate the JSON (`python3 -c "import json;json.load(open(...))"`)
- [ ] Spot-check 3 random URLs again

## 8. Running storylines to re-check each week (as of 2026-12-04)
- 340B Rebate Model Pilot (starts Jan 1, 2027?) vs. S.5858 / H.R. 10770 delay bills; AHA lawsuit (D. Me.)
- Copay accumulator ERISA suits: Heinz v. UnitedHealthcare (D. Conn., response due Dec 8, 2026), Miller v. Anthem (S.D. Ind.)
- HIVHPI v. HHS accumulator ruling enforcement; J&J v. SaveOnSP; AbbVie v. Payer Matrix
- DOL PBM disclosure rule implementation (covers accumulator/maximizer compensation)
- CVS Health separation (announced Nov 4, 2026; Caremark + CVS Specialty stay with Aetna; completion targeted for 1H 2028)
- McKesson/CD&R acquisition of Option Care Health (announced Oct 2026; closing targeted for 1H 2027)
- IRA: 2027 MFPs take effect Jan 1; 2028 MFPs set; Part D OOP cap $2,400 in 2027; PDP market contraction
- DEA telemedicine special registration (effective Jan 1, 2027; apply by Aug 15, 2027)
- TrumpRx / MFN deals and GAO review request; Medicare GLP-1 Bridge; employer GLP-1 direct programs
- CMS-0062-P drug ePA proposed rule (proposed compliance date Oct 1, 2027)
- Pharming Ruconest supply (update expected after investigation)
