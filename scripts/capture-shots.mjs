import { mkdirSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath, pathToFileURL } from "url";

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
const shots = [
  { id: "onboarding", wait: ".id-card" },
  { id: "home", wait: ".home" },
  { id: "predict", wait: ".lab-panel" },
  { id: "paywall", wait: ".gate h1" },
  { id: "loom", wait: ".lab-panel" },
];
const langs = [
  { lang: "zh", folder: "zh-Hans" },
  { lang: "en", folder: "en-US" },
];

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: true,
  args: ["--no-first-run", "--disable-gpu", "--hide-scrollbars"],
});

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 440, height: 956, deviceScaleFactor: 3 });
  for (const { lang, folder } of langs) {
    for (let i = 0; i < shots.length; i++) {
      const s = shots[i];
      await page.goto(`http://127.0.0.1:5173/?shot=${s.id}&lang=${lang}`, {
        waitUntil: "networkidle0",
        timeout: 20000,
      });
      await page.waitForSelector(s.wait, { timeout: 12000 });
      await new Promise((r) => setTimeout(r, 700));
      const n = String(i + 1).padStart(2, "0");
      const dest = join(root, "fastlane/screenshots", folder, `${n}_${s.id}.png`);
      mkdirSync(dirname(dest), { recursive: true });
      await page.screenshot({ path: dest, type: "png" });
      if (lang === "zh") {
        const store = join(root, "store/assets/iphone-69", `${n}-${s.id}.png`);
        mkdirSync(dirname(store), { recursive: true });
        await page.screenshot({ path: store, type: "png" });
      }
      console.log("ok", dest);
    }
  }
} finally {
  await browser.close();
}
