// Read-only Apple release and sales evidence. Never uploads or changes a product.
import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { sign } from "node:crypto";
import { gunzipSync } from "node:zlib";
import { summarizeSalesReport } from "./summarize-sales-report.mjs";

const appId = "6807924553";
const parentSku = "residualstream-lab-001";
const productId = "unlock.lifetime";
const reportDate = process.env.ASC_REPORT_DATE ?? new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10);
if (!/^\d{4}-\d{2}-\d{2}$/.test(reportDate)) throw new Error("ASC_REPORT_DATE must be YYYY-MM-DD");

let config = {};
let token;
try {
  const path = process.env.ASC_API_KEY_CONFIG ?? join(homedir(), ".appstoreconnect/api_key.json");
  config = JSON.parse(await readFile(path, "utf8"));
  const keyPath = config.key_filepath.replace(/^~\//, `${homedir()}/`);
  const now = Math.floor(Date.now() / 1000);
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const payload = `${encode({ alg: "ES256", kid: config.key_id, typ: "JWT" })}.${encode({ iss: config.issuer_id, iat: now, exp: now + 600, aud: "appstoreconnect-v1" })}`;
  const signature = sign("sha256", Buffer.from(payload), { key: await readFile(keyPath), dsaEncoding: "ieee-p1363" });
  token = `${payload}.${signature.toString("base64url")}`;
} catch {
  // Public lookup still works; a missing credential must not become zero sales.
}

async function request(url, authenticated = false) {
  if (authenticated && !token) return { status: "unavailable", reason: "ASC credentials unavailable" };
  try {
    const response = await fetch(url, {
      headers: authenticated ? { Authorization: `Bearer ${token}` } : {},
      redirect: "error",
      signal: AbortSignal.timeout(20000),
    });
    const bytes = Buffer.from(await response.arrayBuffer());
    if (!response.ok) {
      let codes = [];
      try { codes = JSON.parse(bytes.toString()).errors?.map((error) => error.code) ?? []; } catch {}
      return { status: "unavailable", httpStatus: response.status, codes };
    }
    return { status: "ok", bytes };
  } catch {
    return { status: "unavailable", reason: "Network request failed or timed out" };
  }
}

async function json(url, authenticated = false) {
  const result = await request(url, authenticated);
  if (result.status !== "ok") return result;
  try { return { status: "ok", body: JSON.parse(result.bytes.toString("utf8")) }; }
  catch { return { status: "unavailable", reason: "Response is not JSON" }; }
}

const api = (path) => json(`https://api.appstoreconnect.apple.com${path}`, true);
const [versions, purchases, availability, us, cn] = await Promise.all([
  api(`/v1/apps/${appId}/appStoreVersions?include=build&limit=10`),
  api(`/v1/apps/${appId}/inAppPurchasesV2?limit=30`),
  api(`/v2/appAvailabilities/${appId}/territoryAvailabilities?limit=200`),
  json(`https://itunes.apple.com/lookup?id=${appId}&country=us`),
  json(`https://itunes.apple.com/lookup?id=${appId}&country=cn`),
]);

function publicStatus(result) {
  if (result.status !== "ok") return result;
  const app = result.body.results?.find((item) => String(item.trackId) === appId);
  return { status: "ok", listed: Boolean(app), storeUrl: app?.trackViewUrl ?? null, version: app?.version ?? null };
}

const vendorNumber = process.env.ASC_VENDOR_NUMBER ?? config.vendor_number ?? config.vendorNumber;
let sales = { status: "unknown", reportDate, reason: "ASC_VENDOR_NUMBER is not configured; no revenue conclusion can be drawn" };
if (vendorNumber && token) {
  const query = new URLSearchParams({
    "filter[frequency]": "DAILY", "filter[reportDate]": reportDate,
    "filter[reportSubType]": "SUMMARY", "filter[reportType]": "SALES",
    "filter[version]": "1_0", "filter[vendorNumber]": String(vendorNumber),
  });
  const report = await request(`https://api.appstoreconnect.apple.com/v1/salesReports?${query}`, true);
  if (report.status === "ok") {
    try {
      const bytes = report.bytes[0] === 0x1f && report.bytes[1] === 0x8b ? gunzipSync(report.bytes) : report.bytes;
      sales = { reportDate, ...summarizeSalesReport(bytes.toString("utf8"), { parentSku, productId }) };
    } catch {
      sales = { status: "unknown", reportDate, reason: "Sales report could not be parsed; inspect the original report privately" };
    }
  } else sales = { ...report, status: "unknown", reportDate, reason: "No usable report returned; unavailable is not zero sales" };
} else if (vendorNumber && !token) {
  sales = { status: "unknown", reportDate, reason: "ASC credentials unavailable" };
}

const buildMap = new Map((versions.body?.included ?? []).filter((item) => item.type === "builds").map((item) => [item.id, item.attributes]));
const contentStates = availability.body?.data?.flatMap((item) => item.attributes?.contentStatuses ?? []);
const source = await readFile(new URL("../src/lib/product.ts", import.meta.url), "utf8");
const webStoreLinkEnabled = source.match(/export const APP_STORE_RELEASED = (true|false)/)?.[1] === "true";
const publicStores = { us: publicStatus(us), cn: publicStatus(cn) };
const blockers = [];
if (!token) blockers.push("ASC credentials unavailable");
if (!vendorNumber) blockers.push("Sales reports require ASC_VENDOR_NUMBER");
if (Object.values(publicStores).every((store) => store.status === "ok" && !store.listed)) blockers.push("No public listing in the checked US/CN storefronts");
if (Object.values(publicStores).some((store) => store.listed) && !webStoreLinkEnabled) blockers.push("Public listing found: verify IAP availability and update the web release gate after validation");
if ((purchases.body?.data ?? []).some((item) => item.attributes?.productId === productId && item.attributes.state !== "APPROVED")) blockers.push("Lifetime IAP is not approved");

console.log(JSON.stringify({
  observedAt: new Date().toISOString(), appId, parentSku, productId,
  release: versions.status !== "ok" ? versions : {
    status: "ok", truncated: Boolean(versions.body.links?.next),
    versions: versions.body.data.map((item) => ({
      version: item.attributes.versionString, platform: item.attributes.platform,
      state: item.attributes.appStoreState,
      build: buildMap.get(item.relationships?.build?.data?.id)?.version ?? null,
      buildProcessingState: buildMap.get(item.relationships?.build?.data?.id)?.processingState ?? null,
    })),
  },
  iap: purchases.status !== "ok" ? purchases : {
    status: "ok", truncated: Boolean(purchases.body.links?.next),
    products: purchases.body.data.filter((item) => item.attributes.productId === productId).map((item) => ({ productId, state: item.attributes.state })),
  },
  availability: availability.status !== "ok" ? availability : {
    status: "ok", territoriesChecked: availability.body.data.length,
    truncated: Boolean(availability.body.links?.next), contentStates: [...new Set(contentStates)],
  },
  publicStores, webStoreLinkEnabled, sales, blockers,
  evidenceLimits: [
    "Public listing does not prove IAP purchase or restore works.",
    "Sales reports contain estimated proceeds, not bank deposits or net profit.",
    "An aggregate sales report cannot prove a buyer is independent or unsubsidized.",
    "Default report date is two UTC days ago to allow report publication; inspect the reported period.",
  ],
}, null, 2));
