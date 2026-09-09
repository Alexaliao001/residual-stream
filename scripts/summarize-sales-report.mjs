import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';

// Apple Summary Sales Report: proceeds are per unit; refunds normally have
// negative units/customer price and positive proceeds. These are estimates.
const SCALE = 1_000_000n;
const REQUIRED = ['SKU', 'Parent Identifier', 'Units', 'Developer Proceeds',
  'Customer Price', 'Currency of Proceeds', 'Begin Date', 'End Date',
  'Promo Code', 'Order Type', 'CMB'];
const abs = (value) => value < 0n ? -value : value;

function decimal(value, field, line) {
  const match = /^(-?)(\d*)(?:\.(\d{1,6}))?$/.exec(value.trim());
  if (!match || (!match[2] && !match[3])) throw new Error(`Invalid ${field} on line ${line}`);
  return (match[1] ? -1n : 1n) * (BigInt(match[2] || '0') * SCALE + BigInt((match[3] || '').padEnd(6, '0')));
}

function format(value, scale = SCALE) {
  const width = scale.toString().length - 1;
  const magnitude = abs(value);
  const fraction = (magnitude % scale).toString().padStart(width, '0').replace(/0+$/, '');
  return `${value < 0n ? '-' : ''}${magnitude / scale}${fraction ? `.${fraction}` : ''}`;
}

function date(value, line) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  if (!match) throw new Error(`Invalid reporting date on line ${line}`);
  const [, month, day, year] = match;
  const iso = `${year}-${month}-${day}`;
  const parsed = new Date(`${iso}T00:00:00Z`);
  if (!Number.isFinite(parsed.valueOf()) || parsed.toISOString().slice(0, 10) !== iso) {
    throw new Error(`Invalid reporting date on line ${line}`);
  }
  return iso;
}

/** Monetary/unit values are decimal strings, never rounded floating-point sums. */
export function summarizeSalesReport(text, options = {}) {
  if (!options || typeof options !== 'object' || Array.isArray(options)
    || Object.keys(options).some((key) => !['parentSku', 'productId'].includes(key))) {
    throw new Error('Options must contain only parentSku and productId');
  }
  const { parentSku = 'residualstream-lab-001', productId = 'unlock.lifetime' } = options;
  if (![parentSku, productId].every((value) => typeof value === 'string' && value.trim())) {
    throw new Error('parentSku and productId must be nonempty strings');
  }
  if (typeof text !== 'string' || !text.trim()) throw new Error('Empty sales report');
  const lines = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\n+$/, '').split('\n');
  const headers = lines.shift().split('\t').map((name) => name.trim().replace(/^Developer Proceeds \(per unit\)$/, 'Developer Proceeds'));
  if (new Set(headers).size !== headers.length) throw new Error('Duplicate report columns');
  const missing = REQUIRED.filter((name) => !headers.includes(name));
  if (missing.length) throw new Error(`Missing report columns: ${missing.join(', ')}`);
  const currencies = {};
  const observed = new Map();
  const matched = new Map();
  const warnings = new Set();
  let matchedRows = 0;
  let reviewRows = 0;
  for (const [index, line] of lines.entries()) {
    const lineNumber = index + 2;
    const cells = line.split('\t');
    if (cells.length !== headers.length) throw new Error(`Wrong column count on line ${lineNumber}`);
    const row = Object.fromEntries(headers.map((name, i) => [name, cells[i]]));
    const units = decimal(row.Units, 'Units', lineNumber);
    const proceeds = decimal(row['Developer Proceeds'], 'Developer Proceeds', lineNumber);
    const price = decimal(row['Customer Price'], 'Customer Price', lineNumber);
    const currency = row['Currency of Proceeds'];
    if (!/^[A-Z]{3}$/.test(currency)) throw new Error(`Invalid Currency of Proceeds on line ${lineNumber}`);
    const period = { beginDate: date(row['Begin Date'], lineNumber), endDate: date(row['End Date'], lineNumber) };
    if (period.beginDate > period.endDate) throw new Error(`Reversed reporting dates on line ${lineNumber}`);
    const periodKey = `${period.beginDate}/${period.endDate}`;
    observed.set(periodKey, period);
    if (row['Parent Identifier'] !== parentSku || row.SKU !== productId) continue;
    matchedRows++;
    matched.set(periodKey, period);
    const total = currencies[currency] ||= { ordinaryPaidUnits: 0n, refundUnits: 0n,
      freeOrPromotionalUnits: 0n, needsReviewRows: 0, estimatedOrdinarySaleProceeds: 0n,
      estimatedRefundProceeds: 0n, estimatedOtherProceeds: 0n };
    const review = (reason) => {
      total.needsReviewRows++;
      reviewRows++;
      warnings.add(reason);
    };
    if (units === 0n || row.CMB.trim()) {
      review(units === 0n ? 'zero_units_may_be_partial_refund' : 'bundle_credit_or_bundle_row_requires_review');
      continue;
    }
    const amount = abs(units) * abs(proceeds);
    if (units < 0n || price < 0n || proceeds < 0n) {
      total.refundUnits += abs(units);
      total.estimatedRefundProceeds -= amount;
      if (units > 0n || price > 0n || proceeds < 0n) review('nonstandard_refund_signs_require_review');
    } else if (price === 0n || row['Promo Code'].trim() || row['Order Type'].trim()) {
      total.freeOrPromotionalUnits += units;
      total.estimatedOtherProceeds += amount;
      if (price === 0n && proceeds > 0n) review('zero_customer_price_with_positive_proceeds');
    } else {
      total.ordinaryPaidUnits += units;
      total.estimatedOrdinarySaleProceeds += amount;
    }
  }
  for (const total of Object.values(currencies)) {
    const net = total.estimatedOrdinarySaleProceeds + total.estimatedRefundProceeds + total.estimatedOtherProceeds;
    total.estimatedKnownNetProceeds = format(net, SCALE * SCALE);
    total.estimatedNetProceeds = total.needsReviewRows ? null : total.estimatedKnownNetProceeds;
    for (const key of ['ordinaryPaidUnits', 'refundUnits', 'freeOrPromotionalUnits']) total[key] = format(total[key]);
    for (const key of ['estimatedOrdinarySaleProceeds', 'estimatedRefundProceeds', 'estimatedOtherProceeds']) {
      total[key] = format(total[key], SCALE * SCALE);
    }
  }
  const periods = (values) => [...values.values()].sort((a, b) => a.beginDate.localeCompare(b.beginDate) || a.endDate.localeCompare(b.endDate));
  return {
    status: reviewRows ? 'needs_review' : matchedRows ? 'summarized' : 'no_matches',
    scope: { parentSku, productId, totalRows: lines.length, matchedRows,
      observedReportingPeriods: periods(observed), matchedReportingPeriods: periods(matched) },
    currencies, warnings: [...warnings],
    limitations: [
      'Only rows in this supplied report are observed; no matches does not mean lifetime revenue is zero.',
      'Developer proceeds are estimated per-unit amounts, not settled payouts or net profit; currencies are not converted.',
      'Summary rows do not prove customer identity, independent demand, delivery, or absence of self/friend purchases.',
      'Unknown adjustments are excluded from known amounts; do not add overlapping reports together.',
    ],
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const [path, options, ...extra] = process.argv.slice(2);
    if (!path || extra.length) throw new Error('Usage: node scripts/summarize-sales-report.mjs REPORT.tsv[.gz] [JSON_OPTIONS]');
    const bytes = await readFile(path);
    const decoded = bytes[0] === 0x1f && bytes[1] === 0x8b ? gunzipSync(bytes) : bytes;
    const text = new TextDecoder('utf-8', { fatal: true }).decode(decoded);
    console.log(JSON.stringify(summarizeSalesReport(text, options ? JSON.parse(options) : {}), null, 2));
  } catch (error) {
    console.error(JSON.stringify({ status: 'error', error: error.message }));
    process.exitCode = 1;
  }
}
