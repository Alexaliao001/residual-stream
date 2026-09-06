import assert from "node:assert/strict";
import puppeteer from "puppeteer-core";
import { LESSONS } from "../src/data/lessons.ts";

const base = process.env.TEST_BASE_URL ?? "http://127.0.0.1:4175";
const chrome = process.env.CHROME_PATH ?? (process.platform === "darwin"
  ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
  : "/usr/bin/google-chrome");
const browser = await puppeteer.launch({ executablePath: chrome, headless: true });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844 });
  async function chapter(id: string) {
    await page.goto(`${base}/?lang=zh#/chapter/${id}`, { waitUntil: "networkidle0" });
    await page.waitForSelector(".lab-panel");
  }

  await chapter("train");
  for (const [index, step] of LESSONS.train!.entries()) {
    await page.waitForFunction((label) => document.querySelector(".step-kind em")?.textContent?.trim() === label,
      {}, `${index + 1}/${LESSONS.train!.length}`);
    if (step.kind === "do") {
      const target = step.id === "train-d1" ? "SFT" : "偏好 / 奖励";
      const found = await page.evaluate((text) => {
        const button = [...document.querySelectorAll<HTMLButtonElement>(".timeline .step")]
          .find((b) => b.querySelector("strong")?.textContent === text);
        button?.click();
        return Boolean(button);
      }, target);
      assert.ok(found, `training phase button exists: ${target}`);
      await page.waitForSelector(".wait-pill.ok");
    } else if (step.kind === "predict" || step.kind === "check") {
      await page.$$eval(".now-choices .choice", (buttons, answer) => (buttons[answer] as HTMLButtonElement).click(), step.answer);
      await page.waitForSelector(".now .why");
    }
    await page.$eval(".now .btn.gold", (button) => (button as HTMLButtonElement).click());
  }
  await page.waitForSelector(".banner");
  console.log("PASS train completes all 6 steps with the current Preference / reward action");

  await chapter("block");
  const stages: number[][] = [];
  for (let index = 0; index < 5; index++) {
    await page.$$eval(".lab-panel .lab-toolbar button", (buttons, stage) => (buttons[stage] as HTMLButtonElement).click(), index);
    await page.waitForFunction((stage) => document.querySelectorAll(".lab-panel .lab-toolbar button")[stage]?.classList.contains("on"), {}, index);
    stages.push(await page.$$eval(".lab-panel .stream .cell", (cells) => cells.map((cell) => Number(cell.textContent!.replace(/−/g, "-")))));
  }
  assert.equal(stages[2]!.length, 8);
  for (let dimension = 0; dimension < 8; dimension++) {
    const expected = stages[2]![dimension]! + stages[3]![dimension]!;
    const actual = stages[4]![dimension]!;
    assert.ok(Math.abs(expected - actual) <= 0.0150001,
      `displayed residual dimension ${dimension}: ${expected} != ${actual}`);
  }
  console.log("PASS Block displayed stage 3 + stage 4 = stage 5 in all 8 dimensions (rounding tolerance 0.015)");

  await chapter("generate");
  for (let count = 3; count <= 12; count++) {
    await page.$eval(".lab-panel .lab-toolbar .btn.gold", (button) => (button as HTMLButtonElement).click());
    await page.waitForFunction((expected) => document.querySelectorAll(".lab-panel .token-row .token").length === expected, {}, count);
  }
  assert.ok(await page.$eval(".lab-panel .lab-toolbar .btn.gold", (button) => (button as HTMLButtonElement).disabled));
  assert.match(await page.$eval(".lab-panel [role=status]", (status) => status.textContent ?? ""), /12/);
  const atLimit = await page.$eval(".lab-panel", (panel) => panel.textContent);
  await page.$eval(".lab-panel .lab-toolbar .btn.gold", (button) => (button as HTMLButtonElement).click());
  assert.equal(await page.$eval(".lab-panel", (panel) => panel.textContent), atLimit, "disabled sampling must not append a token or log");
  await page.$eval(".lab-panel .lab-toolbar .chip", (button) => (button as HTMLButtonElement).click());
  await page.waitForFunction(() => document.querySelectorAll(".lab-panel .token-row .token").length === 2);
  assert.equal(await page.$eval(".lab-panel .lab-toolbar .btn.gold", (button) => (button as HTMLButtonElement).disabled), false);
  console.log("PASS Generate stops at 12 tokens without another log; reset restores sampling");
} finally {
  await browser.close();
}
