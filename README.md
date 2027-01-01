# UK AEO/GEO, JSON-LD Schema & AI Crawler Checklist (2026)

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.25816837.svg)](https://doi.org/10.5281/zenodo.25816837)

A practical engineering checklist and zero-dependency Node.js CLI validator (`check-aeo`) for auditing UK SME websites for **Answer Engine Optimisation (AEO)**, **Generative Engine Optimisation (GEO)**, clean **JSON-LD structured data**, and **AI search crawler readiness** (Google AI Overviews / AI Mode, ChatGPT Search, Perplexity, and Claude).

Maintained by [Hand On Web Ltd](https://www.handonweb.com/) (Chester, UK · Companies House `15037917` · ICO `ZC232436` · Google Partner for Google Ads) as part of our open engineering documentation for [AI Visibility & GEO services](https://www.handonweb.com/services/ai-visibility), [Technical SEO services](https://www.handonweb.com/services/seo), and our [free browser SEO & AI tools hub](https://www.handonweb.com/tools).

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

## Use it from an AI assistant (MCP server)

Version 1.1.0 adds a read-only [Model Context Protocol](https://modelcontextprotocol.io/) server with no API key and no dependencies. Add it to any MCP client that supports stdio servers:

```json
{
  "mcpServers": {
    "uk-aeo-geo-schema-checklist": {
      "command": "npx",
      "args": ["-y", "github:RezaRazm/uk-aeo-geo-schema-checklist"]
    }
  }
}
```

| Tool | What it does |
|---|---|
| `check_url` | Fetches one page with its `robots.txt` and `llms.txt`, then runs the checks |
| `check_html` | Runs the page checks on HTML you paste in, with no network requests |

The server runs on your own computer and sends nothing to Hand On Web. `check_url` can open any address your computer can reach, so only connect it to assistants you trust.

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

## Related Free Browser SEO, AEO/GEO & Schema Tools

If you prefer hosted browser checks alongside the local CLI, [Hand On Web Ltd](https://www.handonweb.com/) (Riverside Innovation Centre, 1 Castle Drive, Chester `CH1 1SL`) maintains a suite of [free browser SEO & AI visibility tools](https://www.handonweb.com/tools):

### Flagship AI Visibility & Site Audits
- [AI Visibility Checker](https://www.handonweb.com/ai-visibility-checker) — checks how AI assistants discover, describe, and compare a UK business against local competitors.
- [Website Health Check](https://www.handonweb.com/website-health-check) — runs a fast technical SEO, mobile readiness, and on-page hygiene check.

### Technical SEO, Schema & Crawl Tools
- [Schema Markup Generator](https://www.handonweb.com/tools/schema-markup-generator) — generates clean JSON-LD structured data for `Organization`, `LocalBusiness`, and service pages.
- [Robots.txt Generator](https://www.handonweb.com/tools/robots-txt-generator) — builds crawler policies separating search retrieval bots (`Googlebot`, `Bingbot`, `OAI-SearchBot`) from AI training crawlers.
- [XML Sitemap Generator](https://www.handonweb.com/tools/sitemap-generator) — creates standards-compliant XML sitemaps for clean index discovery.
- [Meta Tag Generator](https://www.handonweb.com/tools/meta-tag-generator) — builds valid HTML title, description, canonical, and metadata tags.
- [Google SERP Preview Tool](https://www.handonweb.com/tools/serp-preview) — previews desktop and mobile title/meta pixel truncation before deployment.
- [Heading Structure Checker](https://www.handonweb.com/tools/heading-checker) — audits H1–H6 semantic outline hierarchy for search crawlers and answer engines.
- [Redirect Chain Checker](https://www.handonweb.com/tools/redirect-checker) — traces 301/302/307/308 redirect hops, loops, and final HTTP status codes.
- [Open Graph & Social Card Checker](https://www.handonweb.com/tools/open-graph-checker) — validates server-rendered `og:*` and social share metadata.
- [Website Speed Test](https://www.handonweb.com/tools/website-speed-test) — checks page load performance and Core Web Vitals signals.
- [SSL Certificate Checker](https://www.handonweb.com/tools/ssl-checker) — verifies HTTPS certificate chain validity, expiry, and TLS health.

### UK SME Planning & Agency Services
- [AI ROI Calculator](https://www.handonweb.com/tools/ai-roi-calculator) — estimates time-saving and enquiry-response payback for UK SME AI automation projects.
- [AI Visibility (AEO & GEO) Services](https://www.handonweb.com/services/ai-visibility) & [Technical SEO Services](https://www.handonweb.com/services/seo) — full technical auditing and implementation from [Hand On Web Ltd](https://www.handonweb.com/).
- [Website & AI Security](https://www.handonweb.com/services/website-ai-security) — authorised security reviews and monitoring for websites and AI tools, offered separately.

### Open Repository & Methodology Indexes
- [CERN Zenodo Permanent Archive (v1.0.0 DOI: `10.5281/zenodo.25816837`)](https://doi.org/10.5281/zenodo.25816837) · [Concept DOI (`10.5281/zenodo.25816836`)](https://doi.org/10.5281/zenodo.25816836)
- [LibHunt Index — uk-aeo-geo-schema-checklist](https://www.libhunt.com/r/uk-aeo-geo-schema-checklist)
- [Protocols.io Public Workspace — UK AEO/GEO & Schema Audit Methodology](https://www.protocols.io/workspaces/hand-on-web---uk-aeo-geo-and-schema-audit-methodol)
- [Tableau Public Interactive Viz — UK SME AEO, GEO & Schema Audit Checklist 2026](https://public.tableau.com/app/profile/hand.on.web.ltd/viz/UKSMEAEOGEOandSchemaAuditChecklist2026-HandOnWeb/Sheet1)
- [Tableau Public chart: UK businesses using AI, by number of staff, 2023 to 2026](https://public.tableau.com/app/profile/hand.on.web.ltd/viz/UKBusinessAIUsebySize2023to2026-HandOnWeb/UKAIusebybusinesssize) (Office for National Statistics survey data)
- [Tableau Public chart: what UK local business websites leave out, January 2027](https://public.tableau.com/app/profile/hand.on.web.ltd/viz/UKLocalBusinessSEOGaps2027-HandOnWeb/UKlocalSEOgaps2027) (443 websites checked)
- [Open dataset: AI readiness of 443 UK local business websites, January 2027](https://doi.org/10.6084/m9.figshare.35535337)
- [UK robots.txt, llms.txt and LocalBusiness schema reference sheet](https://3r1xi0y5cj.apidog.io/uk-robots-txt-llms-txt-and-localbusiness-schema-reference-sheet-2027-2584383m0) with copy-ready examples

---

## License

[MIT](LICENSE) — free to use, fork, and integrate into CI pipelines.
