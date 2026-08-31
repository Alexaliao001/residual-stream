import { useEffect, useState } from "react";
import { CHAPTERS } from "../data/curriculum";
import { feedback } from "../lib/feedback";
import { hydrateEntitlement, loadStorePrice, purchaseLifetime, restoreLifetime } from "../lib/iap";
import { pick, useLang } from "../lib/i18n";
import {
  APP_STORE_URL,
  PRICE,
  hasPro,
  identityCopy,
  purchaseSurface,
} from "../lib/product";
import { go, continueAfterUnlock } from "../lib/router";
import type { Identity } from "../types";

export function Paywall({ identity }: { identity: Identity | null }) {
  useLang();
  const surface = purchaseSurface();
  const echo = pick(identityCopy(identity).echo);
  const rest = CHAPTERS.length - 3;
  const [price, setPrice] = useState(`${PRICE.cny} · ${PRICE.usd}`);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const unlocked = hasPro();

  useEffect(() => {
    void hydrateEntitlement();
    void loadStorePrice().then(setPrice);
  }, []);

  async function buy() {
    feedback.tap();
    if (surface === "store-link") {
      location.href = APP_STORE_URL;
      return;
    }
    setBusy(true);
    setErr(null);
    try {
      const r = await purchaseLifetime();
      if (r.ok) {
        feedback.celebrate();
        continueAfterUnlock();
      } else if (!r.cancelled) setErr(r.message ?? pick({ zh: "没买成。", en: "Purchase failed." }));
    } finally {
      setBusy(false);
    }
  }

  async function restore() {
    setBusy(true);
    setErr(null);
    try {
      const r = await restoreLifetime();
      if (r.ok) {
        feedback.success();
        continueAfterUnlock();
      } else setErr(r.message ?? pick({ zh: "没有找到购买记录。", en: "No purchase found." }));
    } finally {
      setBusy(false);
    }
  }

  const cta =
    surface === "native"
      ? pick({ zh: `拧开注意力 · ${price}`, en: `Unlock attention · ${price}` })
      : surface === "local"
        ? pick({ zh: "拧开注意力（本机兑换）", en: "Unlock attention (redeem on this device)" })
        : pick({ zh: "到 App Store 购买", en: "Buy on the App Store" });

  return (
    <div className="gate">
      <p className="kicker">{pick({ zh: "第 4 层门口", en: "Door of layer 4" })}</p>
      <h1>{pick({ zh: "注意力还锁着。", en: "Attention is still locked." })}</h1>
      <p className="lede">
        {echo}{" "}
        {pick({
          zh: "前三层已经证明这台仪器在算真矩阵。下一层会把句子织成热力图——「我」看不见「猫」，因为未来还不存在。",
          en: "The first three layers proved this instrument computes real matrices. The next one weaves sentences into heatmaps — “I” cannot see “cat”, because the future does not exist yet.",
        })}
      </p>
      <p className="formula">
        {pick({ zh: `终身拧开其余 ${rest} 层 + 毕业考`, en: `Lifetime unlock: the remaining ${rest} layers + final exam` })}
        <br />
        <b>{price}</b>
        {"  "}
        {pick({ zh: "一次。不是年费。", en: "once. Not a subscription." })}
      </p>
      <p className="note">
        {pick({
          zh: `对比：Brilliant 年费大约 $150，目录很宽。这里只有 13 颗螺丝，所以卖买断。数字内容走 Apple 内购（${PRICE.sku}），不导到微信付款。`,
          en: `For comparison, Brilliant is ~$150/year with a broad catalog. This one has just 13 screws, so it sells as a one-time unlock. Digital goods go through Apple in-app purchase (${PRICE.sku}).`,
        })}
      </p>
      <div className="cta-row">
        <button className="btn gold" disabled={busy} onClick={() => void buy()}>
          {busy ? pick({ zh: "在等 App Store…", en: "Waiting for the App Store…" }) : cta}
        </button>
        <button className="btn ghost" onClick={() => go({ name: "chapter", id: "predict" })}>
          {pick({ zh: "再免费玩一遍预言机", en: "Play the free predictor again" })}
        </button>
      </div>
      {surface === "native" && (
        <p className="note" style={{ marginTop: 16 }}>
          <button className="text-link" disabled={busy} onClick={() => void restore()}>
            {pick({ zh: "恢复购买", en: "Restore purchases" })}
          </button>
        </p>
      )}
      {err && <p className="pay-err">{err}</p>}
      {unlocked && <p className="note">{pick({ zh: "当前：已解锁。", en: "Current status: unlocked." })}</p>}
    </div>
  );
}
