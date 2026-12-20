import assert from 'node:assert/strict';
import test from 'node:test';
import { buildBulkCsv, parseBulkUrls, sortBulkResults } from './bulkScan';
import type { BulkScanItemResult } from '../types/api';

test('parseBulkUrls reads one URL per line and removes duplicates', () => {
  const urls = parseBulkUrls(
    'https://example.com\n\nhttp://evil.tk/login\nhttps://example.com\n'
  );
  assert.deepEqual(urls, ['https://example.com', 'http://evil.tk/login']);
});

test('parseBulkUrls handles CSV with a header and label column', () => {
  const urls = parseBulkUrls(
    'url,label\nhttps://example.com,legitimate\n"http://bad.tk/x",phishing\n'
  );
  assert.deepEqual(urls, ['https://example.com', 'http://bad.tk/x']);
});

function item(
  url: string,
  risk: number | null,
  error: string | null = null
): BulkScanItemResult {
  return {
    url,
    success: risk !== null,
    error,
    scan:
      risk === null
        ? null
        : ({
            id: 1,
            url,
            domain: 'example.com',
            classification: risk >= 70 ? 'phishing' : 'legitimate',
            risk_score: risk,
            risk_category: risk >= 70 ? 'High' : 'Low',
          } as BulkScanItemResult['scan']),
  };
}

test('sortBulkResults puts highest risk first and failures last', () => {
  const sorted = sortBulkResults([
    item('https://safe.example', 5),
    item('not a url', null, 'invalid'),
    item('http://evil.tk', 95),
  ]);
  assert.deepEqual(
    sorted.map((entry) => entry.url),
    ['http://evil.tk', 'https://safe.example', 'not a url']
  );
});

test('buildBulkCsv includes successes and errors', () => {
  const csv = buildBulkCsv([
    item('http://evil.tk', 95),
    item('bad', null, 'URL must include a hostname.'),
  ]);
  const lines = csv.split('\n');
  assert.equal(lines.length, 3);
  assert.ok(lines[1].includes('phishing'));
  assert.ok(lines[2].includes('URL must include a hostname.'));
});
