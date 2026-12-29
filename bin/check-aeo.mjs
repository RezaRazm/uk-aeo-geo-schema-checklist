#!/usr/bin/env node
/**
 * check-aeo.mjs — Zero-dependency 2026 UK AEO/GEO, JSON-LD & AI Crawler Validator
 * Maintained by Hand On Web Ltd (https://www.handonweb.com/services/ai-visibility)
 * License: MIT
 */

import fs from 'node:fs/promises';
import path from 'node:path';

const RETIRED_SCHEMA_TYPES = new Map([
  ['FAQPage', 'Retired from Google Search rich results (May 2026); keep Q&A in visible semantic HTML instead.'],
  ['HowTo', 'Retired from Google Search rich results (Sep 2023).'],
  ['SpecialAnnouncement', 'Retired schema type.'],
]);

const SEARCH_BOTS = ['Googlebot', 'Bingbot', 'OAI-SearchBot', 'PerplexityBot'];
const TRAINING_BOTS = ['GPTBot', 'ClaudeBot', 'CCBot', 'Google-Extended'];

function stripTags(str) {
  return str.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function parseMetaContent(html, attrName, attrValue) {
  const re = new RegExp(
    `<meta\\b[^>]*${attrName}=["']${attrValue}["'][^>]*content=["']([^"']*)["'][^>]*>|<meta\\b[^>]*content=["']([^"']*)["'][^>]*${attrName}=["']${attrValue}["'][^>]*>`,
    'i'
  );
  const m = html.match(re);
  return m ? (m[1] ?? m[2] ?? '').trim() : null;
}

function parseCanonical(html) {
  const m = html.match(/<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["'][^>]*>|<link\b[^>]*href=["']([^"']+)["'][^>]*rel=["']canonical["'][^>]*>/i);
  return m ? (m[1] ?? m[2] ?? '').trim() : null;
}

function extractJsonLd(html) {
  const blocks = [];
  const errors = [];
  const re = /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match;
  let idx = 0;
  while ((match = re.exec(html)) !== null) {
    idx += 1;
    const raw = match[1].trim();
    if (!raw) continue;
    try {
      const parsed = JSON.parse(raw);
      blocks.push(parsed);
    } catch (err) {
      errors.push(`JSON-LD block #${idx} failed JSON.parse: ${err.message}`);
    }
  }
  return { blocks, errors };
}

function collectNodes(item, out = []) {
  if (!item || typeof item !== 'object') return out;
  if (Array.isArray(item)) {
    for (const entry of item) collectNodes(entry, out);
    return out;
  }
  out.push(item);
  if (Array.isArray(item['@graph'])) collectNodes(item['@graph'], out);
  return out;
}

function parseRobotsTxt(robotsText) {
  const groups = new Map();
  let currentAgents = [];
  for (const rawLine of robotsText.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, '').trim();
    if (!line) continue;
    const colon = line.indexOf(':');
    if (colon === -1) continue;
    const key = line.slice(0, colon).trim().toLowerCase();
    const val = line.slice(colon + 1).trim();
    if (key === 'user-agent') {
      if (currentAgents.length && groups.get(currentAgents[0])?.rules?.length) {
        currentAgents = [];
      }
      const agent = val.toLowerCase();
      currentAgents.push(agent);
      if (!groups.has(agent)) groups.set(agent, { rules: [] });
    } else if ((key === 'disallow' || key === 'allow') && currentAgents.length) {
      for (const agent of currentAgents) {
        groups.get(agent).rules.push({ key, val });
      }
    }
  }

  function isRootBlocked(botName) {
    const specific = groups.get(botName.toLowerCase());
    const fallback = groups.get('*');
    const rules = specific ? specific.rules : (fallback ? fallback.rules : []);
    let blocked = false;
    for (const r of rules) {
      if (r.key === 'disallow' && r.val === '/') blocked = true;
      if (r.key === 'allow' && r.val === '/') blocked = false;
    }
    return blocked;
  }

  const searchBots = Object.fromEntries(SEARCH_BOTS.map((b) => [b, isRootBlocked(b) ? 'blocked' : 'allowed']));
  const trainingBots = Object.fromEntries(TRAINING_BOTS.map((b) => [b, isRootBlocked(b) ? 'blocked' : 'allowed']));
  return { searchBots, trainingBots };
}

export function analyzeHtml(html, { url = null, headers = {}, robots = null, llmsTxt = null } = {}) {
  const issues = [];
  const warnings = [];
  const passes = [];

  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? stripTags(titleMatch[1]) : null;
  if (!title) issues.push('Missing <title> element.');
  else passes.push(`Title present (${title.length} chars).`);

  const description = parseMetaContent(html, 'name', 'description');
  if (!description) warnings.push('Missing <meta name="description">.');
  else passes.push(`Meta description present (${description.length} chars).`);

  const canonical = parseCanonical(html);
  if (!canonical) warnings.push('Missing <link rel="canonical">.');
  else passes.push(`Canonical set: ${canonical}`);

  const robotsMeta = parseMetaContent(html, 'name', 'robots') || '';
  const xRobots = headers['x-robots-tag'] || '';
  const noindex = /\bnoindex\b/i.test(robotsMeta) || /\bnoindex\b/i.test(xRobots);
  if (noindex) issues.push(`Page is marked noindex (meta="${robotsMeta}", X-Robots-Tag="${xRobots}").`);
  else passes.push('Page is indexable (no noindex directive detected).');

  const h1Count = (html.match(/<h1\b[^>]*>/gi) || []).length;
  if (h1Count === 0) warnings.push('No <h1> found in initial HTML (check SSR rendering).');
  else if (h1Count > 1) warnings.push(`Multiple <h1> elements found (${h1Count}).`);
  else passes.push('Single <h1> found in SSR HTML.');

  const { blocks, errors } = extractJsonLd(html);
  for (const err of errors) issues.push(err);

  const nodes = collectNodes(blocks);
  const schemaTypes = new Set();
  let hasOrgOrLocal = false;
  let hasPostalAddress = false;
  let hasSameAs = false;
  let hasTelephone = false;

  for (const node of nodes) {
    const types = Array.isArray(node['@type']) ? node['@type'] : (node['@type'] ? [node['@type']] : []);
    for (const t of types) {
      schemaTypes.add(t);
      if (RETIRED_SCHEMA_TYPES.has(t)) {
        warnings.push(`Retired schema @type "${t}": ${RETIRED_SCHEMA_TYPES.get(t)}`);
      }
      if (['Organization', 'LocalBusiness', 'ProfessionalService', 'Corporation'].includes(t)) {
        hasOrgOrLocal = true;
        if (node.address) hasPostalAddress = true;
        if (node.sameAs && (Array.isArray(node.sameAs) ? node.sameAs.length > 0 : Boolean(node.sameAs))) {
          hasSameAs = true;
        }
        if (node.telephone) hasTelephone = true;
      }
      if (t === 'PostalAddress') hasPostalAddress = true;
    }
  }

  if (blocks.length === 0) {
    warnings.push('No JSON-LD structured data blocks found in initial HTML.');
  } else {
    passes.push(`Parsed ${blocks.length} JSON-LD block(s) (${[...schemaTypes].join(', ') || 'no @type'}).`);
    if (hasOrgOrLocal) {
      passes.push('Organization / LocalBusiness entity present in JSON-LD.');
      if (!hasPostalAddress) warnings.push('Entity JSON-LD is missing a PostalAddress (recommended for UK local GEO).');
      if (!hasTelephone) warnings.push('Entity JSON-LD is missing telephone (recommended for UK NAP consistency).');
      if (!hasSameAs) warnings.push('Entity JSON-LD has no sameAs links (add verified profiles like LinkedIn, Companies House, Clutch, etc.).');
    } else {
      warnings.push('No Organization or LocalBusiness @type detected in JSON-LD.');
    }
  }

  const ukPostcodeMatch = html.match(/\b([A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2})\b/);
  if (ukPostcodeMatch) passes.push(`UK postcode detected in SSR HTML (${ukPostcodeMatch[1]}).`);
  else warnings.push('No UK postcode found in initial HTML (include full UK address in footer/contact for local GEO).');

  let crawlerReport = null;
  if (robots !== null) {
    crawlerReport = parseRobotsTxt(robots);
    const blockedSearch = Object.entries(crawlerReport.searchBots)
      .filter(([, state]) => state === 'blocked')
      .map(([bot]) => bot);
    if (blockedSearch.length > 0) {
      issues.push(`robots.txt blocks search crawlers: ${blockedSearch.join(', ')}.`);
    } else {
      passes.push('robots.txt allows key search crawlers (Googlebot, Bingbot, OAI-SearchBot, PerplexityBot).');
    }
  }

  const llmsStatus = llmsTxt === null ? 'not-checked' : (llmsTxt ? 'present (optional)' : 'absent (optional — not a ranking factor)');

  return {
    target: url || 'local-html',
    summary: {
      issues: issues.length,
      warnings: warnings.length,
      passes: passes.length,
      schemaTypes: [...schemaTypes],
      llmsTxt: llmsStatus,
    },
    issues,
    warnings,
    passes,
    crawlers: crawlerReport,
  };
}

async function fetchText(targetUrl) {
  const res = await fetch(targetUrl, {
    redirect: 'follow',
    headers: {
      'User-Agent': 'uk-aeo-geo-schema-checklist/1.0 (+https://github.com/RezaRazm/uk-aeo-geo-schema-checklist)',
      Accept: 'text/html,text/plain;q=0.9,*/*;q=0.8',
    },
  });
  const text = await res.text();
  const headers = Object.fromEntries(res.headers.entries());
  return { status: res.status, finalUrl: res.url, text, headers };
}

async function runCli() {
  const args = process.argv.slice(2);
  const asJson = args.includes('--json');
  const target = args.find((a) => !a.startsWith('-'));

  if (!target || args.includes('--help') || args.includes('-h')) {
    console.log('Usage: check-aeo <https://example.co.uk | ./page.html> [--json]');
    process.exit(target ? 0 : 1);
  }

  let report;
  if (/^https?:\/\//i.test(target)) {
    const page = await fetchText(target);
    if (page.status >= 400) {
      console.error(`HTTP ${page.status} fetching ${target}`);
      process.exit(1);
    }
    const origin = new URL(page.finalUrl).origin;
    let robots = null;
    let llmsTxt = false;
    try {
      const r = await fetchText(`${origin}/robots.txt`);
      if (r.status === 200) robots = r.text;
    } catch {}
    try {
      const l = await fetchText(`${origin}/llms.txt`);
      llmsTxt = l.status === 200 && l.text.trim().length > 0;
    } catch {}
    report = analyzeHtml(page.text, { url: page.finalUrl, headers: page.headers, robots, llmsTxt });
  } else {
    const html = await fs.readFile(path.resolve(target), 'utf8');
    report = analyzeHtml(html, { url: path.resolve(target) });
  }

  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`\nAEO/GEO Check: ${report.target}`);
    console.log(`Passes: ${report.summary.passes} | Warnings: ${report.summary.warnings} | Issues: ${report.summary.issues}`);
    console.log(`llms.txt: ${report.summary.llmsTxt}`);
    if (report.issues.length) {
      console.log('\nISSUES (fix first):');
      for (const i of report.issues) console.log(`  [FAIL] ${i}`);
    }
    if (report.warnings.length) {
      console.log('\nWARNINGS (recommended improvements):');
      for (const w of report.warnings) console.log(`  [WARN] ${w}`);
    }
    if (report.passes.length) {
      console.log('\nPASSES:');
      for (const p of report.passes) console.log(`  [ OK ] ${p}`);
    }
    if (report.crawlers) {
      console.log('\nCRAWLER POLICY (robots.txt):');
      console.log('  Search bots:  ', report.crawlers.searchBots);
      console.log('  Training bots:', report.crawlers.trainingBots);
    }
  }

  process.exit(report.issues.length > 0 ? 1 : 0);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (isMain) {
  runCli().catch((err) => {
    console.error(err.message || err);
    process.exit(1);
  });
}
