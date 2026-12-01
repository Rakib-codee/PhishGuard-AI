import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classificationBadgeClasses,
  classificationLabel,
  formatFeatureName,
  formatProbability,
  formatScanTime,
  riskCategoryColor,
  riskGaugeColor,
  truncateUrl,
} from './risk';

test('riskGaugeColor follows the 30/70 risk thresholds', () => {
  assert.equal(riskGaugeColor(0), '#34d399');
  assert.equal(riskGaugeColor(29.9), '#34d399');
  assert.equal(riskGaugeColor(30), '#fbbf24');
  assert.equal(riskGaugeColor(69.9), '#fbbf24');
  assert.equal(riskGaugeColor(70), '#f87171');
  assert.equal(riskGaugeColor(100), '#f87171');
});

test('riskCategoryColor maps categories to consistent tones', () => {
  assert.equal(riskCategoryColor('Low'), 'text-emerald-400');
  assert.equal(riskCategoryColor('Medium'), 'text-amber-400');
  assert.equal(riskCategoryColor('High'), 'text-red-400');
});

test('classificationLabel and badges cover all classifications', () => {
  assert.equal(classificationLabel('legitimate'), 'Legitimate');
  assert.equal(classificationLabel('suspicious'), 'Suspicious');
  assert.equal(classificationLabel('phishing'), 'Phishing');
  assert.ok(classificationBadgeClasses('phishing').includes('red'));
  assert.ok(classificationBadgeClasses('suspicious').includes('amber'));
  assert.ok(classificationBadgeClasses('legitimate').includes('emerald'));
});

test('formatProbability renders percentages with one decimal', () => {
  assert.equal(formatProbability(0.9938), '99.4%');
  assert.equal(formatProbability(0), '0.0%');
  assert.equal(formatProbability(1), '100.0%');
});

test('formatFeatureName converts snake_case to Title Case', () => {
  assert.equal(formatFeatureName('suspicious_keyword_count'), 'Suspicious Keyword Count');
  assert.equal(formatFeatureName('url_length'), 'Url Length');
});

test('truncateUrl shortens long URLs with ellipsis', () => {
  const long = `https://example.com/${'a'.repeat(200)}`;
  const truncated = truncateUrl(long, 72);
  assert.equal(truncated.length, 72);
  assert.ok(truncated.endsWith('…'));
  assert.equal(truncateUrl('https://a.b/'), 'https://a.b/');
});

test('formatScanTime handles valid and invalid timestamps', () => {
  assert.equal(formatScanTime('not-a-date'), 'not-a-date');
  assert.ok(formatScanTime('2026-12-01T10:00:00Z').length > 0);
});
