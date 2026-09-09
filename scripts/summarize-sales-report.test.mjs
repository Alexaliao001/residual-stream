import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import test from 'node:test';
import { summarizeSalesReport } from './summarize-sales-report.mjs';

const headers = ['SKU', 'Parent Identifier', 'Units', 'Developer Proceeds', 'Customer Price',
  'Currency of Proceeds', 'Begin Date', 'End Date', 'Promo Code', 'Order Type', 'CMB'];
const base = { SKU: 'unlock.lifetime', 'Parent Identifier': 'residualstream-lab-001', Units: '1',
  'Developer Proceeds': '6.93', 'Customer Price': '9.90', 'Currency of Proceeds': 'USD',
  'Begin Date': '09/08/2026', 'End Date': '09/08/2026', 'Promo Code': '', 'Order Type': '', CMB: '' };
const report = (rows = [{}], columns = headers) => `${columns.join('\t')}\n${rows.map((row) => columns.map((key) => ({ ...base, ...row })[key]).join('\t')).join('\n')}\n`;

test('exact parent and product filters prevent cross-app SKU contamination', () => {
  const result = summarizeSalesReport(report([{}, { 'Parent Identifier': 'different-app', Units: '90' },
    { SKU: 'unlock.lifetime.extra' }, { 'Parent Identifier': 'residualstream-lab-001 ' }]));
  assert.equal(result.scope.totalRows, 4);
  assert.equal(result.scope.matchedRows, 1);
  assert.equal(result.currencies.USD.ordinaryPaidUnits, '1');
  assert.equal(result.currencies.USD.estimatedNetProceeds, '6.93');
});

test('per-unit proceeds multiply exactly without floating-point drift', () => {
  const result = summarizeSalesReport(report([{ Units: '3', 'Developer Proceeds': '.1' }, { 'Developer Proceeds': '0.2' }]));
  assert.equal(result.currencies.USD.ordinaryPaidUnits, '4');
  assert.equal(result.currencies.USD.estimatedOrdinarySaleProceeds, '0.5');
  assert.equal(result.currencies.USD.estimatedNetProceeds, '0.5');
});

test('official refund signs deduct proceeds once, even when units and price are negative', () => {
  const result = summarizeSalesReport(report([{ Units: '100', 'Developer Proceeds': '.70', 'Customer Price': '.99' },
    { Units: '-50', 'Developer Proceeds': '.70', 'Customer Price': '-.99' }]));
  assert.equal(result.status, 'summarized');
  assert.equal(result.currencies.USD.refundUnits, '50');
  assert.equal(result.currencies.USD.estimatedRefundProceeds, '-35');
  assert.equal(result.currencies.USD.estimatedNetProceeds, '35');
});

test('unexpected negative proceeds never become positive refund income', () => {
  for (const Units of ['-2', '2']) {
    const result = summarizeSalesReport(report([{ Units, 'Developer Proceeds': '-3', 'Customer Price': '-5' }]));
    assert.equal(result.status, 'needs_review');
    assert.equal(result.currencies.USD.estimatedRefundProceeds, '-6');
    assert.equal(result.currencies.USD.estimatedKnownNetProceeds, '-6');
    assert.equal(result.currencies.USD.estimatedNetProceeds, null);
  }
});

test('currencies and observed reporting periods remain separate', () => {
  const result = summarizeSalesReport(report([{}, { 'Currency of Proceeds': 'CNY', 'Developer Proceeds': '20',
    'Begin Date': '09/09/2026', 'End Date': '09/09/2026' }]));
  assert.equal(result.currencies.USD.estimatedNetProceeds, '6.93');
  assert.equal(result.currencies.CNY.estimatedNetProceeds, '20');
  assert.deepEqual(result.scope.observedReportingPeriods, [
    { beginDate: '2026-09-08', endDate: '2026-09-08' }, { beginDate: '2026-09-09', endDate: '2026-09-09' }]);
});

test('free, promo-code, and offer rows are not ordinary paid units', () => {
  const result = summarizeSalesReport(report([{ Units: '5', 'Customer Price': '0', 'Developer Proceeds': '0', 'Promo Code': 'CR-RW' },
    { 'Promo Code': 'DISCOUNT', 'Developer Proceeds': '2' }, { 'Order Type': 'SpecialOffer', 'Developer Proceeds': '1' }, {}]));
  assert.equal(result.currencies.USD.ordinaryPaidUnits, '1');
  assert.equal(result.currencies.USD.freeOrPromotionalUnits, '7');
  assert.equal(result.currencies.USD.estimatedOtherProceeds, '3');
  assert.equal(result.currencies.USD.estimatedNetProceeds, '9.93');
});

test('zero-unit partial refunds leave the net estimate unknown', () => {
  const result = summarizeSalesReport(report([{}, { Units: '0', 'Customer Price': '-1', 'Developer Proceeds': '.7' }]));
  assert.equal(result.status, 'needs_review');
  assert.equal(result.currencies.USD.needsReviewRows, 1);
  assert.equal(result.currencies.USD.estimatedKnownNetProceeds, '6.93');
  assert.equal(result.currencies.USD.estimatedNetProceeds, null);
  assert.ok(result.warnings.includes('zero_units_may_be_partial_refund'));
});

test('bundle credits are not silently counted as ordinary refunds', () => {
  const result = summarizeSalesReport(report([{ CMB: 'CMB-C', Units: '-1', 'Customer Price': '-1' }]));
  assert.equal(result.status, 'needs_review');
  assert.equal(result.currencies.USD.refundUnits, '0');
  assert.equal(result.currencies.USD.estimatedNetProceeds, null);
});

test('missing columns, malformed rows and invalid decimals fail explicitly', () => {
  assert.throws(() => summarizeSalesReport(report([{}], headers.filter((key) => key !== 'Parent Identifier'))), /Missing report columns/);
  assert.throws(() => summarizeSalesReport(report() + 'broken\trow\n'), /Wrong column count/);
  assert.throws(() => summarizeSalesReport('not a report'), /Missing report columns/);
  assert.throws(() => summarizeSalesReport(''), /Empty sales report/);
  for (const value of ['NaN', '1e3', '', '1,000', '-', '1.1234567']) {
    assert.throws(() => summarizeSalesReport(report([{ 'Developer Proceeds': value }])), /Invalid Developer Proceeds/);
  }
  assert.throws(() => summarizeSalesReport(report([{ 'Begin Date': '02/30/2026' }])), /Invalid reporting date/);
  assert.throws(() => summarizeSalesReport(report([{ 'End Date': '09/07/2026' }])), /Reversed reporting dates/);
  assert.throws(() => summarizeSalesReport(report([{ 'Currency of Proceeds': '' }])), /Invalid Currency/);
});

test('no matching rows preserve report scope and never imply lifetime zero', () => {
  const result = summarizeSalesReport(report([{ 'Parent Identifier': 'other-app' }]));
  assert.equal(result.status, 'no_matches');
  assert.equal(result.scope.matchedRows, 0);
  assert.equal(result.scope.observedReportingPeriods.length, 1);
  assert.deepEqual(result.scope.matchedReportingPeriods, []);
  assert.deepEqual(result.currencies, {});
  assert.ok(result.limitations.some((value) => value.includes('lifetime revenue')));
});

test('BOM, CRLF and explicit per-unit header are accepted; identity options work', () => {
  const text = '\uFEFF' + report([{ SKU: 'another-product' }]).replace('Developer Proceeds', 'Developer Proceeds (per unit)').replace(/\n/g, '\r\n');
  assert.equal(summarizeSalesReport(text, { productId: 'another-product' }).scope.matchedRows, 1);
  assert.throws(() => summarizeSalesReport(report(), { productId: '' }), /nonempty strings/);
  assert.throws(() => summarizeSalesReport(report(), { unknown: true }), /only parentSku and productId/);
});

test('CLI reads gzip by signature, emits only aggregate JSON, and fails invalid inputs', () => {
  const directory = mkdtempSync(join(tmpdir(), 'sales-report-test-'));
  try {
    const path = join(directory, 'report.bin');
    writeFileSync(path, gzipSync(report()));
    const script = fileURLToPath(new URL('./summarize-sales-report.mjs', import.meta.url));
    const result = JSON.parse(execFileSync(process.execPath, [script, path], { encoding: 'utf8' }));
    assert.equal(result.currencies.USD.ordinaryPaidUnits, '1');
    assert.equal(result.status, 'summarized');
    assert.equal('rows' in result, false);
    writeFileSync(path, 'malformed');
    const failure = spawnSync(process.execPath, [script, path], { encoding: 'utf8' });
    assert.equal(failure.status, 1);
    assert.equal(JSON.parse(failure.stderr).status, 'error');
    assert.equal(failure.stdout, '');
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
