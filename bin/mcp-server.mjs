#!/usr/bin/env node
/**
 * mcp-server.mjs: read-only MCP server (stdio) around check-aeo.mjs.
 * Two tools: check_url and check_html. No API key, no dependencies, nothing is stored.
 * Maintained by Hand On Web Ltd (https://www.handonweb.com/). License: MIT
 */
import readline from 'node:readline';
import { analyzeHtml } from './check-aeo.mjs';

const VERSION = '1.1.0';
const PROTOCOLS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
const MAX_BYTES = 3_000_000;
const TIMEOUT_MS = 15_000;
const UA = `uk-aeo-geo-schema-checklist/${VERSION} (+https://github.com/RezaRazm/uk-aeo-geo-schema-checklist)`;
const annotations = { readOnlyHint: true, destructiveHint: false, idempotentHint: true };

const TOOLS = [
  {
    name: 'check_url',
    title: 'Check a public web page',
    description: 'Fetch one public page plus its robots.txt and llms.txt, then report indexability, title, canonical, H1, JSON-LD, UK address signals and which search and AI crawlers robots.txt blocks at the site root.',
    inputSchema: { type: 'object', properties: { url: { type: 'string', description: 'Full http(s) URL of the page' } }, required: ['url'], additionalProperties: false },
    annotations: { ...annotations, openWorldHint: true },
  },
  {
    name: 'check_html',
    title: 'Check raw HTML',
    description: 'Run the same page checks on HTML you supply, for example a draft that is not live yet. Makes no network requests.',
    inputSchema: {
      type: 'object',
      properties: { html: { type: 'string', description: 'HTML source' }, robots_txt: { type: 'string', description: 'Optional robots.txt content' } },
      required: ['html'],
      additionalProperties: false,
    },
    annotations: { ...annotations, openWorldHint: false },
  },
];

async function readCapped(res) {
  const chunks = [];
  let size = 0;
  for await (const chunk of res.body ?? []) {
    size += chunk.length;
    if (size > MAX_BYTES) throw new Error(`Response is larger than ${MAX_BYTES} bytes`);
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

async function get(url) {
  const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(TIMEOUT_MS), headers: { 'User-Agent': UA, Accept: 'text/html,text/plain;q=0.9,*/*;q=0.8' } });
  return { status: res.status, url: res.url, headers: Object.fromEntries(res.headers), text: await readCapped(res) };
}

async function checkUrl({ url }) {
  let target;
  try { target = new URL(url); } catch { throw new Error('url must be a full http(s) URL'); }
  if (!['http:', 'https:'].includes(target.protocol)) throw new Error('Only http and https URLs are supported');
  const page = await get(target);
  if (page.status >= 400) throw new Error(`HTTP ${page.status} fetching ${target}`);
  const origin = new URL(page.url).origin;
  const [robots, llms] = await Promise.all(['/robots.txt', '/llms.txt'].map((p) => get(origin + p).catch(() => null)));
  return analyzeHtml(page.text, {
    url: page.url,
    headers: page.headers,
    robots: robots?.status === 200 ? robots.text : null,
    llmsTxt: llms ? llms.status === 200 && llms.text.trim().length > 0 : null,
  });
}

async function callTool(name, args = {}) {
  if (name === 'check_url') {
    if (typeof args.url !== 'string') throw new Error('url is required');
    return checkUrl(args);
  }
  if (typeof args.html !== 'string') throw new Error('html is required');
  return analyzeHtml(args.html, { robots: typeof args.robots_txt === 'string' ? args.robots_txt : null });
}

async function handle({ method, params }) {
  switch (method) {
    case 'initialize':
      return {
        protocolVersion: PROTOCOLS.includes(params?.protocolVersion) ? params.protocolVersion : PROTOCOLS[0],
        capabilities: { tools: {} },
        serverInfo: { name: 'uk-aeo-geo-schema-checklist', title: 'UK AEO/GEO and Schema Checker', version: VERSION, websiteUrl: 'https://www.handonweb.com/services/ai-visibility' },
      };
    case 'ping':
      return {};
    case 'tools/list':
      return { tools: TOOLS };
    case 'tools/call': {
      if (!TOOLS.some((t) => t.name === params?.name)) throw Object.assign(new Error(`Unknown tool: ${params?.name}`), { code: -32602 });
      try {
        const report = await callTool(params.name, params.arguments);
        return { content: [{ type: 'text', text: JSON.stringify(report, null, 2) }] };
      } catch (err) {
        return { content: [{ type: 'text', text: err.message }], isError: true };
      }
    }
    default:
      throw Object.assign(new Error(`Method not found: ${method}`), { code: -32601 });
  }
}

const send = (msg) => process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', ...msg })}\n`);

readline.createInterface({ input: process.stdin }).on('line', async (line) => {
  if (!line.trim()) return;
  let msg;
  try { msg = JSON.parse(line); } catch { return send({ id: null, error: { code: -32700, message: 'Parse error' } }); }
  if (msg?.id === undefined || !msg.method) return; // notifications and stray responses need no reply
  try { send({ id: msg.id, result: await handle(msg) }); } catch (err) { send({ id: msg.id, error: { code: err.code ?? -32603, message: err.message } }); }
});
