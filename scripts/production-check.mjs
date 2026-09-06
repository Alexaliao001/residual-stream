import assert from "node:assert/strict";
import puppeteer from "puppeteer-core";

// Use a production preview or the published site, never the dev server.
const base = (process.env.TEST_BASE_URL ?? "http://127.0.0.1:4176").replace(/\/$/, "");
const chrome = process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const infoResponse = await fetch(`${base}/build-info.json`);
assert.equal(infoResponse.status, 200);
assert.deepEqual(await infoResponse.json(), { mode: "production", previewTools: false });
console.log("PASS served build is production with preview tools disabled");

const browser = await puppeteer.launch({ executablePath: chrome, headless: true });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewport({ width: 390, height: 844 });
  await page.goto(`${base}/?lang=zh`, { waitUntil: "networkidle0" });
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem("residual-stream-lab/entitlement", "pro");
    localStorage.setItem("residual-stream-lab/store-preview", "0");
  });
  await page.goto(`${base}/?lang=zh&shot=modern&store-preview=0#/chapter/modern`, { waitUntil: "networkidle0" });
  await page.waitForSelector(".gate .btn.gold");
  assert.equal(await page.evaluate(() => document.documentElement.classList.contains("shot")), false);
  assert.equal(await page.evaluate(() => document.documentElement.dataset.shot), undefined);
  assert.equal(await page.$(".lab-panel"), null);
  assert.equal(await page.$eval(".gate .btn.gold", (button) => button.disabled), true);
  assert.match(await page.$eval(".gate .btn.gold", (button) => button.textContent), /待审核/);
  assert.doesNotMatch(await page.$eval("body", (body) => body.innerText), /本机模拟解锁|人工解锁|US\$17\.99|¥98/);
  console.log("PASS production ignores screenshot/cached web unlocks; pending web purchase is disabled");

  await page.click(".gate .btn.ghost");
  await page.waitForSelector(".loom");
  assert.match(await page.$eval(".chapter-head h1", (title) => title.textContent), /对视/);
  const weights = await page.$$eval(".matrix tbody tr:first-child td", (cells) => cells.map((cell) => Number(cell.title)));
  assert.deepEqual(weights, [1, 0, 0]);
  console.log("PASS free attention experiment works in production");

  for (const width of [320, 390, 1280]) {
    await page.setViewport({ width, height: 844 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `horizontal overflow at ${width}px`);
  }
  console.log("PASS production lesson fits 320px, 390px and desktop widths");

  for (const [path, expected] of [["support.html", "Help"], ["privacy.html", "Privacy"]]) {
    const response = await fetch(`${base}/${path}`);
    assert.equal(response.status, 200, path);
    assert.match(response.headers.get("content-type") ?? "", /text\/html/);
    assert.ok((await response.text()).includes(expected), `${path} has actual content, not a SPA fallback`);
  }
  assert.deepEqual(errors, []);
  console.log("PASS support/privacy content resolves; no browser runtime errors");
} finally {
  await browser.close();
}
