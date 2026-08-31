import { fileURLToPath, pathToFileURL } from "url";
import { dirname, join } from "path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

async function loadPuppeteer() {
  try {
    return await import("puppeteer-core");
  } catch {
    const fallback = "/tmp/rs-shot-npm/node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js";
    return await import(pathToFileURL(fallback).href);
  }
}

const puppeteer = await loadPuppeteer();
const chrome = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const BASE = "http://127.0.0.1:5173";
let failures = 0;

function check(name, ok, extra = "") {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${extra ? ` — ${extra}` : ""}`);
  if (!ok) failures += 1;
}

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: true,
  args: ["--no-first-run", "--disable-gpu"],
});

async function freshPage(lang = "zh") {
  const page = await browser.newPage();
  await page.setViewport({ width: 440, height: 956, deviceScaleFactor: 2 });
  await page.goto(`${BASE}/?lang=${lang}`, { waitUntil: "networkidle0" });
  await page.evaluate(() => localStorage.clear());
  return page;
}

try {
  // 1. Fresh user lands on onboarding
  let page = await freshPage();
  await page.reload({ waitUntil: "networkidle0" });
  await page.waitForSelector(".id-card", { timeout: 10000 });
  const cards = await page.$$eval(".id-card", (els) => els.length);
  check("onboarding shows 3 identities", cards === 3, `found ${cards}`);

  // 2. Pick engineer -> chapter predict
  await page.click(".id-card");
  await page.waitForSelector(".lesson", { timeout: 10000 });
  const h1 = await page.$eval(".chapter-head h1", (el) => el.textContent);
  check("identity pick opens layer 01", h1.includes("预言机"), `h1=${h1}`);

  // 3. Interact with predict lab (tap a candidate word)
  const before = await page.$$eval(".token-row .token", (els) => els.length);
  await page.click(".bars .col .token");
  await new Promise((r) => setTimeout(r, 300));
  const after = await page.$$eval(".token-row .token", (els) => els.length);
  check("predict lab extends the sentence", after === before + 1, `tokens ${before} -> ${after}`);

  // 4. Locked layer redirects to paywall (simulate store preview: localhost unlocks all otherwise)
  await page.evaluate(() => localStorage.setItem("residual-stream-lab/store-preview", "1"));
  await page.evaluate(() => (location.hash = "#/chapter/loom"));
  await page.waitForSelector(".gate", { timeout: 10000 });
  const gateH1 = await page.$eval(".gate h1", (el) => el.textContent);
  check("loom redirects free user to paywall", gateH1.includes("注意力还锁着"), `h1=${gateH1}`);

  // 5. Paywall escape hatch back to free layer
  await page.click(".gate .btn.ghost");
  await page.waitForSelector(".lesson", { timeout: 10000 });
  check("paywall ghost button returns to free layer", true);

  // 6. Settings renders
  await page.evaluate(() => (location.hash = "#/settings"));
  await page.waitForSelector(".settings-list", { timeout: 10000 });
  const rows = await page.$$eval(".settings-list .set-row", (els) => els.length);
  check("settings lists rows", rows >= 4, `rows=${rows}`);

  // 7. Language toggle switches UI (mobile: button lives in the nav drawer)
  await page.evaluate(() => (location.hash = "#/"));
  await page.waitForSelector(".home", { timeout: 10000 });
  const menuBtn = await page.$(".topbar-menu");
  if (menuBtn) {
    await menuBtn.click();
    await page.waitForSelector(".sidebar.open", { timeout: 10000 });
  }
  await page.evaluate(() => {
    const btn = document.querySelectorAll(".lang-switch button")[1];
    btn?.click();
  });
  await new Promise((r) => setTimeout(r, 400));
  const homeH1 = await page.$eval(".home-intro h1", (el) => el.textContent);
  check("EN toggle translates home", homeH1.includes("Twist the model open"), `h1=${homeH1}`);

  // 8. English funnel end-to-end
  await page.close();
  page = await freshPage("en");
  await page.reload({ waitUntil: "networkidle0" });
  await page.waitForSelector(".id-card", { timeout: 10000 });
  const enH1 = await page.$eval(".gate h1", (el) => el.textContent);
  check("EN locale onboards in English", enH1.includes("twisting"), `h1=${enH1}`);
  await page.click(".id-card");
  await page.waitForSelector(".lesson", { timeout: 10000 });
  const enChapter = await page.$eval(".chapter-head h1", (el) => el.textContent);
  check("EN chapter 01 title", enChapter.includes("Predictor"), `h1=${enChapter}`);

  console.log(failures === 0 ? "\nFUNNEL OK" : `\nFUNNEL FAILURES: ${failures}`);
  process.exitCode = failures === 0 ? 0 : 1;
} finally {
  await browser.close();
}
