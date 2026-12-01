import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildHealthErrorResult,
  ENVIRONMENT_CAPABILITIES,
  MILESTONE_ROADMAP,
  normalizeHealthResponse,
  resolveApiBaseUrl,
} from './healthStatus';

test('resolveApiBaseUrl defaults to /api when env is empty', () => {
  assert.equal(resolveApiBaseUrl(undefined), '/api');
  assert.equal(resolveApiBaseUrl('   '), '/api');
  assert.equal(resolveApiBaseUrl('http://localhost:8000/api/'), 'http://localhost:8000/api');
});

test('normalizeHealthResponse maps valid healthy payload', () => {
  const result = normalizeHealthResponse(
    {
      status: 'healthy',
      service: 'PhishGuard AI API',
      version: '0.1.0',
      milestone: 1,
      environment: 'development',
      database_status: 'connected (sqlite)',
      ml_engine_status: 'pending_milestone_4',
      timestamp: '2026-12-01T10:00:00Z',
    },
    18,
    '2026-12-01T10:00:01Z'
  );

  assert.equal(result.connectionStatus, 'connected');
  assert.equal(result.errorMessage, null);
  assert.equal(result.latencyMs, 18);
  assert.equal(result.data?.database_status, 'connected (sqlite)');
});

test('normalizeHealthResponse flags degraded backend honestly', () => {
  const result = normalizeHealthResponse(
    {
      status: 'degraded',
      service: 'PhishGuard AI API',
      database_status: 'unavailable',
    },
    42,
    '2026-12-01T10:00:01Z'
  );

  assert.equal(result.connectionStatus, 'degraded');
  assert.ok(result.errorMessage?.includes('degraded'));
});

test('buildHealthErrorResult produces clear offline explanation on 503', () => {
  const result = buildHealthErrorResult(undefined, 503, 12, '2026-12-01T10:00:01Z');
  assert.equal(result.connectionStatus, 'unavailable');
  assert.equal(result.data, null);
  assert.ok(result.errorMessage?.includes('port 8001'));
});

test('roadmap marks only week 1 as completed in Milestone 1', () => {
  const completed = MILESTONE_ROADMAP.filter((m) => m.status === 'completed');
  assert.equal(completed.length, 1);
  assert.equal(completed[0].week, 1);
  assert.equal(MILESTONE_ROADMAP.length, 8);
  assert.ok(ENVIRONMENT_CAPABILITIES.length >= 4);
});
