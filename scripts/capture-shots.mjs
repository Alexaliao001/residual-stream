import assert from "node:assert/strict";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const chrome = process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const BASE = process.env.TEST_BASE_URL ?? "http://127.0.0.1:4177";
const build = await (await fetch(`${BASE}/build-info.json`)).json();
assert.equal(build.mode, "screenshots", "Serve dist-shots, not the production or development build.");
assert.equal(build.previewTools, true);
const shots = ["loom", "block", "modern", "predict", "home"];
const previousShots = ["01_onboarding", "02_home", "03_predict", "04_paywall", "05_loom"];
const langs = [
  { lang: "zh", folders: ["zh-Hans"] },
  { lang: "en", folders: ["en-US", "ja", "ko"] },
];
const staging = mkdtempSync(join(tmpdir(), "residual-shots-"));
const captures = [];
const errors = [];
const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: true,
  args: ["--no-first-run", "--disable-gpu", "--hide-scrollbars"],
});

try {
  const page = await browser.newPage();
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewport({ width: 440, height: 956, deviceScaleFactor: 3 });
  await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  for (const { lang, folders } of langs) {
    for (let i = 0; i < shots.length; i++) {
      const id = shots[i];
      await page.goto(`${BASE}/?shot=${id}&lang=${lang}`, { waitUntil: "networkidle0", timeout: 20000 });
      assert.equal(await page.evaluate(() => document.documentElement.dataset.shot), id, "Use the isolated screenshot build.");
      const anchor = id === "home" ? ".home" : ["block", "predict"].includes(id) ? ".rail" : ".lab-panel";
      await page.waitForSelector(anchor, { timeout: 12000 });
      await page.evaluate(() => document.fonts.ready);
      if (id === "loom") {
        await page.$eval(".lab-panel .token-row .token:last-child", (button) => button.click());
        await page.waitForSelector(".loom-thread");
      } else if (id === "block") {
        await page.$eval(".lab-panel .chip:nth-child(3)", (button) => button.click());
        await page.waitForFunction(() => document.querySelector(".lab-panel .chip.on")?.textContent.includes("x+Δ"));
      } else if (id === "modern") {
        await page.focus(".lab-panel input[type=range]");
        for (let n = 0; n < 8; n++) await page.keyboard.press("ArrowRight");
        assert.equal(await page.$eval(".lab-panel input[type=range]", (input) => input.value), "4096");
      } else if (id === "predict") {
        await page.click(".bars .lbl");
        await page.click(".bars .lbl");
      }
      if (["block", "modern", "predict"].includes(id)) await page.click("details.notes summary");
      await page.evaluate((selector) => {
        const panel = document.querySelector(selector);
        const topbar = document.querySelector(".topbar");
        window.scrollTo({ top: window.scrollY + panel.getBoundingClientRect().top - topbar.getBoundingClientRect().height - 12, behavior: "instant" });
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      }, anchor);
      await new Promise((resolve) => setTimeout(resolve, 350));
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `${id}/${lang} overflows horizontally`);
      const name = `${String(i + 1).padStart(2, "0")}_${id}`;
      const file = join(staging, `${lang}_${name}.png`);
      await page.screenshot({ path: file, type: "png" });
      const png = readFileSync(file);
      assert.equal(png.readUInt32BE(16), 1320);
      assert.equal(png.readUInt32BE(20), 2868);
      captures.push({ lang, folders, name, file });
      console.log("captured", file);
    }
  }
  assert.deepEqual(errors, [], "Screenshot pages produced runtime errors.");
} finally {
  await browser.close();
}

// Only replace the five generated screenshot slots; leave icons and other material alone.
for (const { lang, folders, name, file } of captures) {
  for (const folder of folders) {
    const dest = join(root, "fastlane/screenshots", folder);
    mkdirSync(dest, { recursive: true });
    copyFileSync(file, join(dest, `${name}.png`));
  }
  if (lang === "zh") {
    const dest = join(root, "store/assets/iphone-69");
    mkdirSync(dest, { recursive: true });
    copyFileSync(file, join(dest, `${name.replace("_", "-")}.png`));
  }
}
for (const folder of langs.flatMap(({ folders }) => folders)) {
  for (const name of previousShots) {
    const file = join(root, "fastlane/screenshots", folder, `${name}.png`);
    if (existsSync(file)) unlinkSync(file);
  }
}
for (const name of previousShots) {
  const file = join(root, "store/assets/iphone-69", `${name.replace("_", "-")}.png`);
  if (existsSync(file)) unlinkSync(file);
}
writeFileSync(join(staging, "receipt.json"), JSON.stringify({ base: BASE, build, width: 1320, height: 2868, shots, captures, runtimeErrors: errors }, null, 2));
console.log("Installed 25 screenshots. Receipt:", join(staging, "receipt.json"));
