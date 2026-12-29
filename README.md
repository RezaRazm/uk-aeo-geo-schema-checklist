# UK AEO/GEO, JSON-LD Schema & AI Crawler Checklist (2026)

A practical engineering checklist and zero-dependency Node.js CLI validator (`check-aeo`) for auditing UK SME websites for **Answer Engine Optimisation (AEO)**, **Generative Engine Optimisation (GEO)**, clean **JSON-LD structured data**, and **AI search crawler readiness** (Google AI Overviews / AI Mode, ChatGPT Search, Perplexity, and Claude).

Maintained by [Hand On Web Ltd](https://www.handonweb.com/) (Chester, UK · Companies House `15037917` · Google Partner) as part of our open engineering documentation for [AI Visibility & GEO services](https://www.handonweb.com/services/ai-visibility).

---

## Quickstart (CLI Validator)

Requires **Node.js 20+** (zero npm dependencies).

```bash
# Audit a live URL (HTML + JSON-LD + robots.txt + optional llms.txt)
node bin/check-aeo.mjs https://example.co.uk/

# Output machine-readable JSON (useful in CI checks)
node bin/check-aeo.mjs https://example.co.uk/ --json

# Audit a local HTML build artefact before deployment
node bin/check-aeo.mjs ./dist/index.html

# Run unit tests
npm test
```

---

## 1. Search Crawlers vs AI Training Crawlers (`robots.txt`)

One of the most common mistakes on UK SME sites in 2026 is blocking **AI search retrieval bots** by accident when trying to block **model training scrapers**. Treat them separately:

| Category | User-Agents | Recommendation |
|---|---|---|
| **Search & live citation bots** | `Googlebot`, `Bingbot`, `OAI-SearchBot`, `PerplexityBot` | **Allow** on all public service, pricing, case study, and tool pages. Blocking `OAI-SearchBot` or `Bingbot` removes you from live ChatGPT Search citations. |
| **Model training crawlers** | `GPTBot`, `ClaudeBot`, `CCBot`, `Google-Extended` | **Policy choice.** Blocking training bots does not penalise search rankings; decide based on your publishing policy rather than fear of SEO penalties. |

Also verify:
- Server-side rendered (SSR) HTML returns `HTTP 200` to both desktop browsers and `Googlebot` — do not hide primary navigation, pricing, or JSON-LD behind client-only JavaScript or `inert` mobile drawers.
- Zero accidental `noindex` directives in `<meta name="robots">` or `X-Robots-Tag` headers on money pages.

---

## 2. 2026 JSON-LD Schema Checklist for UK Businesses

Keep structured data factual, server-rendered, and aligned with what is visibly written on the page.

### Recommended core types
- **`Organization` + `LocalBusiness` / `ProfessionalService`**: include exact legal name, canonical `url`, UK landline `telephone` in E.164 (`+44 ...`), public email, `foundingDate`, Companies House `identifier`, full UK `PostalAddress` (`streetAddress`, `addressLocality`, `addressRegion`, `postalCode`, `addressCountry: "GB"`), `areaServed`, and verified `sameAs` links (Companies House, LinkedIn, Clutch, Trustpilot, etc.).
- **`Service`**: link to the parent `@id` organisation, name the specific UK service, and match visible GBP pricing or deliverables where published.
- **Template:** See [`examples/uk-service-business-schema.json`](examples/uk-service-business-schema.json).

### Retired schema types to stop maintaining (2026 baseline)
- **`FAQPage`** — retired from Google Search rich results in **May 2026**. Keep real buyer questions and concise 45–60 word answers in visible semantic HTML (`<h2>`/`<h3>` + `<p>`), rather than expecting rich snippets from `FAQPage` JSON-LD.
- **`HowTo`** — retired in **September 2023**.
- **`SpecialAnnouncement`** — retired.

---

## 3. UK Entity & Citation Consistency (What AI Assistants Actually Check)

AI search engines cross-check your website against independent UK sources (Google Business Profile, Companies House, industry directories, and press) before recommending a business:

1. **Exact NAP & Legal Identity:** Use one consistent company name, full UK postcode, one primary office landline, and one canonical `https://www.` domain across your website footer, JSON-LD, GBP, and third-party profiles.
2. **Verifiable Proof Over Superlatives:** Replace empty claims (`"#1 best agency"`) with checkable facts — dated case studies, transparent GBP pricing, legal registrations (Companies House, ICO where applicable), and named service areas.
3. **Clean Off-Site Consensus:** Prioritise genuine UK directories, trade bodies, and editorial press with clean backlink profiles over bulk link farms or paid placements.

---

## 4. Honest Note on `llms.txt`

`/llms.txt` is an **optional** Markdown directory file for AI tools. It is **not** a Google ranking factor and should never replace clean HTML, accurate canonicals, fast SSR rendering, or verifiable third-party citations. If you publish one, keep it short, factual, and synced with your real canonical URLs.

---

## Related Free Browser Tools & Open References

If you prefer a hosted browser audit without running the CLI locally:
- [AI Visibility Checker](https://www.handonweb.com/ai-visibility-checker) — check how AI assistants describe and compare a UK business against local competitors.
- [Website Health Check](https://www.handonweb.com/website-health-check) — quick technical and mobile readiness check.
- [AI Visibility & GEO Services](https://www.handonweb.com/services/ai-visibility) — full technical AEO/GEO auditing from [Hand On Web Ltd](https://www.handonweb.com/) (Riverside Innovation Centre, 1 Castle Drive, Chester `CH1 1SL`).

Open repository & methodology indexes:
- [LibHunt Index — uk-aeo-geo-schema-checklist](https://www.libhunt.com/r/uk-aeo-geo-schema-checklist)
- [Protocols.io Public Workspace — UK AEO/GEO & Schema Audit Methodology](https://www.protocols.io/workspaces/hand-on-web---uk-aeo-geo-and-schema-audit-methodol)
- [Tableau Public Interactive Viz — UK SME AEO, GEO & Schema Audit Checklist 2026](https://public.tableau.com/app/profile/hand.on.web.ltd/viz/UKSMEAEOGEOandSchemaAuditChecklist2026-HandOnWeb/Sheet1)

---

## License

[MIT](LICENSE) — free to use, fork, and integrate into CI pipelines.
