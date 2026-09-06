/**
 * 全工作流原子测试：驱动 13 章课程的每个状态（看一眼/动手/先猜/过关）、
 * 毕业考、付费墙、持久化、身份守卫、分享卡、语言、音乐、设置清除。
 * 运行：npm run test:flow（另开终端启动 npm run dev）
 */
import puppeteer from "puppeteer-core";
import { EXAM } from "../src/data/exam.ts";

const chrome = process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const BASE = process.env.TEST_BASE_URL ?? "http://127.0.0.1:5173";
let failures = 0;

function check(name, ok, extra = "") {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${extra ? ` — ${extra}` : ""}`);
  if (!ok) failures += 1;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: true,
  args: ["--no-first-run", "--disable-gpu", "--autoplay-policy=no-user-gesture-required"],
});

async function freshPage(lang = "zh") {
  const page = await browser.newPage();
  page.on("dialog", (d) => d.accept());
  page.on("console", (m) => {
    if (m.type() === "error") console.log(`  [console.error] ${m.text()}`);
  });
  await page.setViewport({ width: 440, height: 956, deviceScaleFactor: 2 });
  await page.goto(`${BASE}/?lang=${lang}`, { waitUntil: "networkidle0" });
  await page.evaluate(() => localStorage.clear());
  return page;
}

async function stepNum(page) {
  return page.evaluate(() => document.querySelector(".step-kind em")?.textContent?.trim() ?? "");
}

/** Click the gold advance button and wait until the step counter actually changes (or the banner appears). */
async function advanceAndWait(page) {
  const before = await stepNum(page);
  await page.evaluate(() => {
    const btn = document.querySelector(".now .btn.gold");
    btn?.click();
  });
  try {
    await page.waitForFunction(
      (prev) => {
        const cur = document.querySelector(".step-kind em")?.textContent?.trim() ?? "";
        return cur !== prev || document.querySelector(".banner") !== null;
      },
      { timeout: 4000 },
      before,
    );
  } catch {
    /* fall through; caller re-checks kind */
  }
  await sleep(150);
}

async function clickChipByText(page, text) {
  const ok = await page.evaluate((t) => {
    const el = [...document.querySelectorAll(".chip, .step, .token-row .token, .lab-toolbar .btn")].find((b) => b.textContent.includes(t));
    if (!el) return false;
    el.click();
    return true;
  }, text);
  await sleep(250);
  return ok;
}

async function setRangeByLabel(page, labelPrefix, value) {
  const ok = await page.evaluate(
    (prefix, v) => {
      const labels = [...document.querySelectorAll("label.range")];
      const lab = labels.find((l) => l.textContent.trim().startsWith(prefix));
      const input = lab?.querySelector("input[type=range]");
      if (!input) return false;
      const set = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
      set.call(input, String(v));
      input.dispatchEvent(new Event("input", { bubbles: true }));
      return true;
    },
    labelPrefix,
    value,
  );
  await sleep(250);
  return ok;
}

async function setTextInput(page, selector, value) {
  const ok = await page.evaluate(
    (sel, v) => {
      const input = document.querySelector(sel);
      if (!input) return false;
      const set = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
      set.call(input, v);
      input.dispatchEvent(new Event("input", { bubbles: true }));
      return true;
    },
    selector,
    value,
  );
  await sleep(300);
  return ok;
}

async function clickNthBarButton(page, n) {
  await page.evaluate((idx) => {
    const btns = document.querySelectorAll(".bars .col .lbl");
    btns[idx]?.click();
  }, n);
  await sleep(250);
}

// ---------- per-chapter do-step action cycler ----------
function makeActions(page) {
  async function qkvAction(qi, kj) {
    // Two separate clicks with a render gap between them: QKVLab emits
    // pair-set from the closure state, so a same-tick double click would
    // report a stale Q index on the second event.
    await page.evaluate((a) => {
      document.querySelectorAll(".compare .col")[0]?.querySelectorAll(".chip")?.[a]?.click();
    }, qi);
    await sleep(250);
    await page.evaluate((b) => {
      document.querySelectorAll(".compare .col")[1]?.querySelectorAll(".chip")?.[b]?.click();
    }, kj);
    await sleep(250);
  }

  return {
    predict: [() => clickNthBarButton(page, 4)],
    token: [
      () => setRangeByLabel(page, "合并步数", 0),
      () => setRangeByLabel(page, "合并步数", 8),
    ],
    embed: [
      () => clickChipByText(page, "狗"),
      () => clickChipByText(page, "猫"),
      () => clickChipByText(page, "黑"),
      () => clickChipByText(page, "猫"),
    ],
    loom: [
      () => clickChipByText(page, "关掉：允许看未来"),
      () => clickChipByText(page, "因果掩码开"),
    ],
    qkv: [
      () => qkvAction(1, 2),
      ...[[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [2, 0], [2, 1], [2, 2]].map(([a, b]) => () => qkvAction(a, b)),
    ],
    softmax: [
      () => setRangeByLabel(page, "T=", 0.2),
      () => setRangeByLabel(page, "模拟", 200),
    ],
    mask: [() => clickChipByText(page, "关掉（作弊）"), () => clickChipByText(page, "因果掩码开")],
    heads: [() => clickChipByText(page, "头 1")],
    rope: [
      () => setRangeByLabel(page, "位置", 12),
      () => setRangeByLabel(page, "位置", 0),
    ],
    block: [1, 2, 4].map((i) => () =>
      page.evaluate((idx) => {
        document.querySelectorAll(".lab-toolbar .chip")[idx]?.click();
      }, i).then(() => sleep(250)),
    ),
    generate: [
      () => clickChipByText(page, "生成下一个"),
      () => clickChipByText(page, "生成下一个"),
      () => clickChipByText(page, "生成下一个"),
      async () => {
        await setRangeByLabel(page, "T=", 0.2);
        await clickChipByText(page, "生成下一个");
      },
    ],
    train: [() => clickChipByText(page, "SFT"), () => clickChipByText(page, "偏好 / 奖励")],
    modern: [
      async () => {
        await setRangeByLabel(page, "d ", 4096);
        await setRangeByLabel(page, "层", 32);
        await setRangeByLabel(page, "d_ff", 11008);
        await setRangeByLabel(page, "词表", 32000);
      },
      () => setRangeByLabel(page, "词表", 150000),
    ],
  };
}

const CHAPTER_ORDER = ["predict", "token", "embed", "loom", "qkv", "softmax", "mask", "heads", "rope", "block", "generate", "train", "modern"];

async function currentStepKind(page) {
  return page.evaluate(() => {
    const now = document.querySelector(".now");
    if (!now) return document.querySelector(".banner") ? "finished" : "none";
    for (const k of ["read", "do", "predict", "check"]) if (now.classList.contains(`now-${k}`)) return k;
    return "unknown";
  });
}

async function answerChoicesUntilRevealed(page) {
  // Deterministic: walk choice indices in order, click each once, stop when revealed.
  // Reset any stale tried-markers left over from previous steps (React reuses keyed nodes).
  await page.evaluate(() => {
    document.querySelectorAll(".now-choices .choice").forEach((b) => delete b.dataset.tried);
  });
  for (let i = 0; i < 8; i++) {
    const revealed = await page.evaluate(() => Boolean(document.querySelector(".now .why")));
    if (revealed) return true;
    const clicked = await page.evaluate(() => {
      const btns = [...document.querySelectorAll(".now-choices .choice")];
      const next = btns.find((b) => !b.dataset.tried && !b.disabled);
      if (!next) return false;
      next.dataset.tried = "1";
      next.click();
      return true;
    });
    if (!clicked) break;
    await sleep(320);
  }
  return page.evaluate(() => Boolean(document.querySelector(".now .why")));
}

async function runChapter(page, id, hooks = {}, ACTIONS = makeActions(page)) {
  await page.evaluate((cid) => (location.hash = `#/chapter/${cid}`), id);
  await page.waitForSelector(".lesson", { timeout: 10000 });
  const actions = ACTIONS[id];
  let ai = 0;
  let checkSeen = 0;
  let lastStepNum = "";
  let stuckCount = 0;
  for (let guard = 0; guard < 80; guard++) {
    const kind = await currentStepKind(page);
    if (kind === "finished") break;
    const num = await stepNum(page);
    if (num === lastStepNum) stuckCount += 1;
    else stuckCount = 0;
    lastStepNum = num;
    if (stuckCount > 14) {
      console.log(`  [stuck] lesson ${id} at step ${num} kind=${kind}`);
      break;
    }
    if (kind === "read") {
      await advanceAndWait(page);
    } else if (kind === "do") {
      const met = await page.evaluate(() => Boolean(document.querySelector(".wait-pill.ok")));
      if (met) {
        if (hooks.onDoMet) await hooks.onDoMet();
        await advanceAndWait(page);
        continue;
      }
      // spotlight cue test on first do step of loom
      if (hooks.cueTest) {
        await page.evaluate(() => document.querySelector(".step-body .cue")?.click());
        await sleep(200);
        const hit = await page.evaluate(() => document.querySelector(".lab-panel")?.classList.contains("cue-hit"));
        check("cue click spotlights the bench", Boolean(hit));
        hooks.cueTest = false;
      }
      const act = actions[ai % actions.length];
      ai += 1;
      await act();
    } else if (kind === "predict" || kind === "check") {
      // wrong-path test on the first check step of the whole run
      if (kind === "check" && checkSeen === 0 && hooks.wrongPath) {
        hooks.wrongPath = false;
        await page.evaluate(() => {
          const btn = document.querySelectorAll(".now-choices .choice")[0];
          btn?.click();
        });
        await sleep(300);
        const noted = await page.evaluate(() =>
          Boolean([...document.querySelectorAll(".now .note")].find((n) => n.textContent.includes("还不对") || n.textContent.includes("Not yet"))),
        );
        const stillEnabled = await page.evaluate(() =>
          [...document.querySelectorAll(".now-choices .choice")].some((b) => !b.disabled),
        );
        const shook = await page.evaluate(() => document.querySelector(".now-choices .choice.bad") !== null);
        check("check step: wrong answer shakes and stays open", noted && stillEnabled && shook);
      }
      checkSeen += 1;
      const revealed = await answerChoicesUntilRevealed(page);
      check(`lesson ${id}: ${kind} step reveals`, revealed);
      if (kind === "check" && hooks.burstCheck) {
        hooks.burstCheck = false;
        const burst = await page.evaluate(() => document.querySelectorAll(".burst i").length);
        check("correct check answer fires particle burst", burst > 0, `${burst} particles`);
      }
      await advanceAndWait(page);
    } else {
      await sleep(300);
    }
  }
  const done = await page.evaluate(() => Boolean(document.querySelector(".banner")));
  check(`chapter ${id} completes`, done);
  const saved = await page.evaluate(
    (cid) => JSON.parse(localStorage.getItem("residual-stream-lab/v3") ?? "{}").chapters?.[cid]?.completed,
    id,
  );
  check(`chapter ${id} persisted as completed`, Boolean(saved));
  // matrix rows visible (loom) — the reveal animation must end at opacity 1
  if (id === "loom") {
    const op = await page.evaluate(() => {
      const tr = document.querySelector(".matrix-reveal tbody tr");
      return tr ? getComputedStyle(tr).opacity : null;
    });
    check("loom heatmap rows are visible after reveal", op === "1", `opacity=${op}`);
  }
  // Completing a lesson should not interrupt it with an unsolicited share sheet.
  check(`chapter ${id} does not auto-open sharing`, !(await page.$(".sheet-back")));
  await page.evaluate(() => [...document.querySelectorAll(".banner button")].find((b) => b.textContent.includes("分享这一课"))?.click());
  const sheet = await page.evaluate(() => Boolean(document.querySelector(".sheet-back")));
  check(`chapter ${id} has an explicit share action`, sheet);
  if (sheet) {
    await page.evaluate(() => {
      const btn = [...document.querySelectorAll(".sheet .btn")].find((b) => !b.classList.contains("gold"));
      btn?.click();
    });
    await sleep(300);
    const gone = await page.evaluate(() => !document.querySelector(".sheet-back"));
    check(`chapter ${id} share sheet dismisses`, gone);
  }
  return done;
}

try {
  // ===== A. fresh identity funnel =====
  const page = await freshPage();
  await page.reload({ waitUntil: "networkidle0" });
  await page.waitForSelector('[data-testid="onboarding-attention"]', { timeout: 10000 });

  // A direct lesson link must be usable without an identity questionnaire.
  await page.evaluate(() => (location.hash = "#/chapter/token"));
  await sleep(400);
  await page.waitForSelector(".lesson", { timeout: 10000 });
  check("direct free lesson opens without choosing an identity", await page.$eval(".chapter-head h1", (h) => h.textContent.includes("切词")));

  await page.evaluate(() => (location.hash = "#/onboarding"));
  await sleep(300);
  // reveal system: data-reveal elements become .in
  await page.click('[data-testid="onboarding-attention"]');
  await page.waitForSelector(".lesson", { timeout: 10000 });
  await sleep(900);
  const revealedHome = await page.evaluate(() => {
    const els = document.querySelectorAll("[data-reveal]");
    return els.length === 0 || [...els].every((e) => e.classList.contains("in"));
  });
  check("reveal system settles (all data-reveal .in)", revealedHome);

  // ===== B. run all 13 chapters through every state =====
  const hooks = { wrongPath: true, burstCheck: true, cueTest: false };
  for (const id of CHAPTER_ORDER) {
    if (id === "loom") hooks.cueTest = true;
    await runChapter(page, id, hooks);
  }

  // ===== C. home after all lit: counters + resume + reveal =====
  await page.evaluate(() => (location.hash = "#/"));
  await page.waitForSelector(".home", { timeout: 10000 });
  await sleep(1100);
  const meta = await page.evaluate(() => document.querySelector(".home-meta")?.textContent ?? "");
  check("home shows 13/13 lit after full run", meta.includes("13/13"), `meta=${meta.trim()}`);
  const homeRevealed = await page.evaluate(() => {
    const els = [...document.querySelectorAll("[data-reveal]")];
    return els.length > 0 && els.every((e) => e.classList.contains("in"));
  });
  check("home entrance reveal settles on all blocks", homeRevealed);

  // ===== D. exam with a deliberate wrong answer =====
  await page.evaluate(() => (location.hash = "#/exam"));
  await page.waitForSelector(".quiz", { timeout: 10000 });
  // pick feedback: aria-pressed marks the selection
  await page.evaluate(() => document.querySelectorAll(".quiz h3 ~ div")[0]?.querySelectorAll(".choice")[0]?.click());
  await sleep(300);
  const pressed = await page.evaluate(() => document.querySelectorAll(".quiz h3 ~ div")[0]?.querySelector(".choice[aria-pressed='true']") !== null);
  check("exam pick marks aria-pressed", pressed);
  const answers = EXAM.map((q) => q.answer);
  // Submit a genuinely incorrect first attempt, then verify that a later perfect
  // practice run cannot overwrite the original assessment result.
  for (let i = 0; i < EXAM.length; i++) {
    await page.evaluate(({ q, a }) => {
      document.querySelectorAll(".quiz h3 ~ div")[q]?.querySelectorAll(".choice")[a]?.click();
    }, { q: i, a: (EXAM[i].answer + 1) % EXAM[i].choices.length });
  }
  await page.click(".quiz .btn.gold");
  await page.waitForSelector(".quiz .stat");
  check("first assessment records incorrect attempt", (await page.$eval(".quiz .stat", (e) => e.textContent)) === "0/10");
  await page.click(".quiz .btn.ghost");
  for (let i = 0; i < 10; i++) {
    await page.evaluate(
      ({ q, a }) => {
        const blocks = document.querySelectorAll(".quiz h3 ~ div");
        blocks[q]?.querySelectorAll(".choice")[a]?.click();
      },
      { q: i, a: answers[i] },
    );
    await sleep(120);
  }
  await page.evaluate(() => {
    const btn = [...document.querySelectorAll(".quiz .btn.gold")].find((b) => !b.disabled);
    btn?.click();
  });
  await sleep(500);
  const score = await page.evaluate(() => document.querySelector(".quiz .stat")?.textContent ?? "");
  check("exam scores 10/10", score === "10/10", `score=${score}`);
  const goodCount = await page.evaluate(() => document.querySelectorAll(".quiz .choice.good").length);
  check("exam all-correct marks 10 good cells", goodCount === 10, `good=${goodCount}`);
  const examSaved = await page.evaluate(() => JSON.parse(localStorage.getItem("residual-stream-lab/v3") ?? "{}").chapters?.exam?.completed);
  check("exam completion persisted", examSaved === true);
  const firstAttempt = await page.evaluate(() => JSON.parse(localStorage.getItem("residual-stream-lab/v3") ?? "{}").examFirstAttempt);
  check("practice does not overwrite first assessment", firstAttempt?.correct === 0 && firstAttempt?.total === 10 && !Number.isNaN(Date.parse(firstAttempt?.at)));

  // ===== E. persistence across reload =====
  await page.reload({ waitUntil: "networkidle0" });
  await page.waitForSelector(".quiz");
  const restoredFirstAttempt = await page.evaluate(() =>
    [...document.querySelectorAll("p.note")].some((p) => p.textContent.includes("首次提交：0/10")),
  );
  check("first assessment survives reload and appears in the quiz", restoredFirstAttempt);
  await page.evaluate(() => (location.hash = "#/"));
  await page.waitForSelector(".home", { timeout: 10000 });
  await sleep(1100);
  const meta2 = await page.evaluate(() => document.querySelector(".home-meta")?.textContent ?? "");
  check("progress survives reload", meta2.includes("13/13"), `meta=${meta2.trim()}`);

  // ===== F. settings wipe returns to onboarding =====
  await page.evaluate(() => (location.hash = "#/settings"));
  await page.waitForSelector(".settings-list", { timeout: 10000 });
  await page.evaluate(() => {
    const btn = [...document.querySelectorAll(".set-row")].find((b) => b.classList.contains("danger"));
    btn?.click();
  });
  await sleep(500);
  const wipedState = await page.evaluate(() => {
    const raw = localStorage.getItem("residual-stream-lab/v3");
    if (!raw) return { identity: null, chapters: {} };
    const p = JSON.parse(raw);
    return { identity: p.identity ?? null, chapters: p.chapters ?? {} };
  });
  const backToGate = await page.evaluate(() => Boolean(document.querySelector('[data-testid="onboarding-attention"]')));
  check(
    "wipe resets identity and chapters",
    wipedState.identity === null && Object.keys(wipedState.chapters).length === 0,
    `identity=${wipedState.identity} chapters=${Object.keys(wipedState.chapters).length}`,
  );
  check("wipe returns to onboarding", backToGate);
  await page.close();

  // ===== G. paywall funnel → local unlock → continueAfterUnlock =====
  const page2 = await freshPage();
  await page2.reload({ waitUntil: "networkidle0" });
  await page2.waitForSelector('[data-testid="onboarding-attention"]', { timeout: 10000 });
  await page2.click('[data-testid="onboarding-attention"]');
  await page2.waitForSelector(".lesson", { timeout: 10000 });
  await page2.evaluate(() => localStorage.setItem("residual-stream-lab/store-preview", "1"));
  await page2.evaluate(() => (location.hash = "#/chapter/heads"));
  await page2.waitForSelector(".gate", { timeout: 10000 });
  const paywallH1 = await page2.$eval(".gate h1", (el) => el.textContent);
  check("store preview shows paywall for heads", paywallH1.includes("完整的生成过程"), `h1=${paywallH1}`);
  await page2.evaluate(() => {
    const btn = document.querySelector(".gate .btn.gold");
    btn?.click();
  });
  await page2.waitForSelector(".lesson", { timeout: 10000 });
  const unlockedTitle = await page2.$eval(".chapter-head h1", (el) => el.textContent);
  check("local purchase unlocks and continues to intended layer", unlockedTitle.includes("多头"), `h1=${unlockedTitle}`);
  const ent = await page2.evaluate(() => localStorage.getItem("residual-stream-lab/entitlement"));
  check("entitlement persisted", ent === "pro");
  await page2.evaluate(() => {
    localStorage.setItem("residual-stream-lab/store-preview", "1");
    location.hash = "#/exam";
  });
  await page2.waitForSelector(".gate .btn.gold");
  await page2.click(".gate .btn.gold");
  await page2.waitForSelector(".quiz");
  check("direct exam resumes to exam after local unlock", true);

  // music toggle: three clicks must flip the persisted state each time
  await page2.evaluate(() => (location.hash = "#/"));
  await page2.waitForSelector(".home", { timeout: 10000 });
  await page2.evaluate(() => {
    const menu = document.querySelector(".topbar-menu");
    menu?.click();
  });
  await sleep(600);
  const musicStates = [];
  for (let i = 0; i < 3; i++) {
    await page2.evaluate(() => document.querySelector(".music-btn")?.click());
    await sleep(800);
    musicStates.push(await page2.evaluate(() => localStorage.getItem("residual-stream-lab/music")));
  }
  check(
    "music toggle flips persisted state each click",
    musicStates[0] !== musicStates[1] && musicStates[1] !== musicStates[2],
    `states=${musicStates.join(",")}`,
  );
  await page2.close();

  // ===== H. EN locale full chapter =====
  const page3 = await freshPage("en");
  await page3.reload({ waitUntil: "networkidle0" });
  await page3.waitForSelector('[data-testid="onboarding-attention"]', { timeout: 10000 });
  await page3.click('[data-testid="onboarding-attention"]');
  await page3.waitForSelector(".lesson", { timeout: 10000 });
  // read step in EN
  await advanceAndWait(page3);
  await sleep(300);
  const kind = await currentStepKind(page3);
  check("EN attention starts with a prediction", kind === "predict", `kind=${kind}`);
  const enPrompt = await page3.$eval(".step-body", (e) => e.textContent);
  check("EN attention asks about causal mask", enPrompt.includes("causal mask"), `prompt=${enPrompt}`);
  await page3.close();

  console.log(failures === 0 ? "\nFLOW OK" : `\nFLOW FAILURES: ${failures}`);
  process.exitCode = failures === 0 ? 0 : 1;
} finally {
  await browser.close();
}
