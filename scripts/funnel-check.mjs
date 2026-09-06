import puppeteer from "puppeteer-core";

const BASE = process.env.TEST_BASE_URL ?? "http://127.0.0.1:5173";
const chrome = process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
let failures = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failures += 1;
}
const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ["--no-first-run", "--disable-gpu"] });
async function freshPage(lang = "zh") {
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844 });
  await page.goto(`${BASE}/?lang=${lang}`, { waitUntil: "networkidle0" });
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem("residual-stream-lab/store-preview", "1"); });
  await page.reload({ waitUntil: "networkidle0" });
  return page;
}
async function clickText(page, text) {
  await page.evaluate((label) => [...document.querySelectorAll("button")].find((button) => button.textContent.includes(label))?.click(), text);
}
try {
  const page = await freshPage();
  await page.waitForSelector('[data-testid="onboarding-attention"]');
  check("welcome offers a free experiment and a basics path", Boolean(await page.$('[data-testid="onboarding-basics"]')));
  const headerHeight = await page.$eval(".topbar", (header) => header.getBoundingClientRect().height);
  check("mobile header does not expand into empty space", headerHeight <= 64, `${headerHeight}px`);
  await page.click('[data-testid="onboarding-attention"]');
  await page.waitForSelector(".matrix");
  check("free attention opens without identity selection", page.url().endsWith("#/chapter/loom"));
  const weights = () => page.$$eval(".matrix tbody tr:first-child td", (cells) => cells.map((cell) => Number(cell.title)));
  check("causal first row has no future weights", (await weights()).slice(1).every((weight) => weight === 0));
  await clickText(page, "关掉：允许看未来");
  await page.waitForFunction(() => Number(document.querySelector(".matrix tbody tr:first-child td:nth-of-type(2)").title) > 0);
  check("mask switch changes the actual probabilities", (await weights()).slice(1).every((weight) => weight > 0));
  await clickText(page, "因果掩码开");
  await page.waitForFunction(() => Number(document.querySelector(".matrix tbody tr:first-child td:nth-of-type(2)").title) === 0);
  check("restoring mask removes future links", await page.$$eval(".loom path.loom-draw", (paths) => paths.length === 1));
  await page.goto(`${BASE}/?lang=zh#/chapter/heads`, { waitUntil: "networkidle0" });
  await page.waitForSelector(".gate h1");
  check("paid chapter gates after four free lessons", (await page.$eval(".gate", (gate) => gate.textContent)).includes("9 课"));
  await page.click(".gate .btn.ghost");
  await page.waitForSelector(".matrix");
  check("paywall returns to the full free attention experiment", page.url().endsWith("#/chapter/loom"));
  await page.goto(`${BASE}/?lang=zh#/settings`, { waitUntil: "networkidle0" });
  check("settings provides working help entry", await page.$$eval(".set-row", (rows) => rows.some((row) => row.getAttribute("href")?.endsWith("/support.html"))));
  await page.close();

  const en = await freshPage("en");
  check("English welcome clearly names the learning task", (await en.$eval(".gate h1", (heading) => heading.textContent)).includes("tokens"));
  await en.click('[data-testid="onboarding-basics"]');
  await en.waitForSelector(".lesson");
  check("English basics path starts at prediction", en.url().endsWith("#/chapter/predict"));
  await en.close();
  console.log(failures ? `FUNNEL FAILURES: ${failures}` : "FUNNEL OK");
  process.exitCode = failures ? 1 : 0;
} finally { await browser.close(); }
