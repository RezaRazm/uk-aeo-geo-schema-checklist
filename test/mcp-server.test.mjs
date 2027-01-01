import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';

async function talk(messages) {
  const p = spawn(process.execPath, [new URL('../bin/mcp-server.mjs', import.meta.url).pathname], { stdio: ['pipe', 'pipe', 'inherit'] });
  let out = '';
  p.stdout.on('data', (d) => { out += d; });
  p.stdin.end(messages.map((m) => (typeof m === 'string' ? m : JSON.stringify({ jsonrpc: '2.0', ...m }))).join('\n') + '\n');
  await once(p, 'close');
  return out.trim().split('\n').map((l) => JSON.parse(l));
}

test('initialize, list and check_html', async () => {
  const r = await talk([
    { id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18' } },
    { method: 'notifications/initialized' },
    { id: 2, method: 'tools/list' },
    { id: 3, method: 'tools/call', params: { name: 'check_html', arguments: { html: '<title>x</title><meta name="robots" content="noindex">', robots_txt: 'User-agent: *\nDisallow: /' } } },
  ]);
  const by = Object.fromEntries(r.map((m) => [m.id, m]));
  assert.equal(r.length, 3);
  assert.equal(by[1].result.protocolVersion, '2025-06-18');
  assert.deepEqual(by[2].result.tools.map((t) => t.name), ['check_url', 'check_html']);
  const report = JSON.parse(by[3].result.content[0].text);
  assert.equal(report.summary.issues, 2);
});

test('bad input returns errors, not crashes', async () => {
  const r = await talk([
    'not json',
    { id: 1, method: 'nope' },
    { id: 2, method: 'tools/call', params: { name: 'missing' } },
    { id: 3, method: 'tools/call', params: { name: 'check_url', arguments: { url: 'file:///etc/passwd' } } },
  ]);
  const by = Object.fromEntries(r.map((m) => [m.id, m]));
  assert.equal(by.null.error.code, -32700);
  assert.equal(by[1].error.code, -32601);
  assert.equal(by[2].error.code, -32602);
  assert.equal(by[3].result.isError, true);
});
