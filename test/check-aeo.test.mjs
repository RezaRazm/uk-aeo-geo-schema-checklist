import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeHtml } from '../bin/check-aeo.mjs';

test('valid UK service page passes with zero issues and zero warnings', () => {
  const html = `<!doctype html>
  <html lang="en-GB">
  <head>
    <title>Example Agency Chester — Technical SEO & AI Visibility</title>
    <meta name="description" content="Chester technical SEO and AI search visibility for UK SMEs." />
    <link rel="canonical" href="https://example.co.uk/" />
    <script type="application/ld+json">
      {
        "@context": "https://schema.org",
        "@type": "ProfessionalService",
        "name": "Example Agency Ltd",
        "url": "https://example.co.uk/",
        "telephone": "+44 1244 000000",
        "address": {
          "@type": "PostalAddress",
          "streetAddress": "1 Castle Drive",
          "addressLocality": "Chester",
          "postalCode": "CH1 1SL",
          "addressCountry": "GB"
        },
        "sameAs": ["https://www.linkedin.com/company/example/"]
      }
    </script>
  </head>
  <body>
    <h1>Technical SEO & AI Visibility in Chester</h1>
    <p>1 Castle Drive, Chester CH1 1SL</p>
  </body>
  </html>`;

  const robots = `User-agent: *\nAllow: /\nUser-agent: GPTBot\nDisallow: /\n`;
  const report = analyzeHtml(html, { url: 'https://example.co.uk/', robots, llmsTxt: false });
  assert.equal(report.issues.length, 0);
  assert.equal(report.warnings.length, 0);
  assert.equal(report.crawlers.searchBots['OAI-SearchBot'], 'allowed');
  assert.equal(report.crawlers.trainingBots['GPTBot'], 'blocked');
});

test('flags noindex, retired FAQPage schema, and blocked search bot', () => {
  const html = `<!doctype html>
  <html><head>
    <title>Test</title>
    <meta name="robots" content="noindex, follow" />
    <script type="application/ld+json">{"@context":"https://schema.org","@type":"FAQPage"}</script>
  </head><body></body></html>`;

  const robots = `User-agent: OAI-SearchBot\nDisallow: /\n`;
  const report = analyzeHtml(html, { robots });
  assert.ok(report.issues.some((i) => i.includes('noindex')));
  assert.ok(report.issues.some((i) => i.includes('OAI-SearchBot')));
  assert.ok(report.warnings.some((w) => w.includes('FAQPage')));
});

test('flags invalid JSON-LD syntax as an issue', () => {
  const html = `<html><head><title>Broken</title><script type="application/ld+json">{bad json}</script></head><body><h1>Broken</h1></body></html>`;
  const report = analyzeHtml(html);
  assert.ok(report.issues.some((i) => i.includes('JSON.parse')));
});
