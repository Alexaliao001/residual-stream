import { useEffect, useState } from "react";
import { CHAPTERS } from "../data/curriculum";
import { feedback } from "../lib/feedback";
import { loadStorePrice, purchaseLifetime, restoreLifetime } from "../lib/iap";
import { pick, useLang } from "../lib/i18n";
import { APP_STORE_RELEASED, APP_STORE_URL, FREE_CHAPTERS, hasPro, purchaseSurface } from "../lib/product";
import { go, continueAfterUnlock } from "../lib/router";

export function Paywall() {
  useLang();
  const surface = purchaseSurface();
  const rest = CHAPTERS.length - FREE_CHAPTERS.length;
  const [price, setPrice] = useState<string | null>(null);
  const [loadingPrice, setLoadingPrice] = useState(surface === "native");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const unlocked = hasPro();
  const webPending = surface === "store-link" && !APP_STORE_RELEASED;

  useEffect(() => {
    if (surface !== "native") return;
    let active = true;
    void loadStorePrice().then((value) => {
      if (active) {
        setPrice(value);
        setLoadingPrice(false);
      }
    });
    return () => { active = false; };
  }, [surface]);

  async function retryPrice() {
    setLoadingPrice(true);
    setPrice(await loadStorePrice());
    setLoadingPrice(false);
  }

  async function buy() {
    feedback.tap();
    if (unlocked) {
      continueAfterUnlock();
      return;
    }
    if (surface === "store-link") {
      if (APP_STORE_RELEASED) location.href = APP_STORE_URL;
      return;
    }
    setBusy(true);
    setErr(null);
    try {
      const result = await purchaseLifetime();
      if (result.ok) {
        feedback.celebrate();
        continueAfterUnlock();
      } else if (!result.cancelled) {
        setErr(result.message ?? pick({ zh: "购买未完成，请重试。", en: "Purchase was not completed. Please try again." }));
      }
    } finally {
      setBusy(false);
    }
  }

  async function restore() {
    setBusy(true);
    setErr(null);
    try {
      const result = await restoreLifetime();
      if (result.ok) {
        feedback.success();
        continueAfterUnlock();
      } else setErr(result.message ?? pick({ zh: "没有找到购买记录。", en: "No purchase found." }));
    } finally {
      setBusy(false);
    }
  }

  const cta = unlocked
    ? pick({ zh: "继续学习", en: "Continue learning" })
    : surface === "native"
      ? price
        ? pick({ zh: `一次性解锁 · ${price}`, en: `Lifetime unlock · ${price}` })
        : pick({ zh: "等待商品价格", en: "Waiting for product price" })
      : surface === "local"
        ? pick({ zh: "本机模拟解锁 · 不会收费", en: "Simulate local unlock · no charge" })
        : webPending
          ? pick({ zh: "iPhone 版待审核 · 暂不可购买", en: "iPhone app awaiting review · unavailable" })
          : pick({ zh: "前往 App Store", en: "View on the App Store" });

  return (
    <div className="gate">
      <p className="kicker">{pick({ zh: "继续理解 Transformer", en: "Continue exploring Transformers" })}</p>
      <h1>{pick({ zh: "把注意力，连成完整的生成过程。", en: "Connect attention to the full generation process." })}</h1>
      <p className="lede">
        {pick({
          zh: `前 ${FREE_CHAPTERS.length} 课包含预测、切词、向量与注意力实验。接下来的 ${rest} 课，带你拆解 Q/K/V、残差连接与采样，并用综合练习检验自己的解释。`,
          en: `The first ${FREE_CHAPTERS.length} lessons include prediction, tokenization, embeddings, and attention. Continue with ${rest} lessons on Q/K/V, residual connections, and sampling, then check your explanations in a practice quiz.`,
        })}
      </p>
      <p className="formula">
        {pick({ zh: `一次性解锁其余 ${rest} 课与综合练习`, en: `Lifetime access to ${rest} more lessons and the practice quiz` })}
        {surface === "native" && price && <><br /><b>{price}</b></>}
      </p>
      <p className="note">
        {webPending
          ? pick({ zh: "iPhone 版本正在等待 App Store 审核，当前网页无法购买。你可以完整体验前 4 课。", en: "The iPhone app is awaiting App Store review. Purchases are unavailable on the web. All 4 free lessons are available to try." })
          : pick({ zh: "一次购买，无自动续费。已购买的用户可在 iPhone App 内恢复购买。", en: "One purchase, no recurring charge. Previous purchases can be restored in the iPhone app." })}
      </p>
      {surface === "native" && !price && !unlocked && (
        <p className="note" role="status">
          {loadingPrice
            ? pick({ zh: "正在读取 App Store 商品价格…", en: "Loading the App Store price…" })
            : <>{pick({ zh: "暂时无法读取商品价格。", en: "The product price is temporarily unavailable." })}{" "}<button className="text-link" onClick={() => void retryPrice()}>{pick({ zh: "重试", en: "Retry" })}</button></>}
        </p>
      )}
      <div className="cta-row">
        <button className="btn gold" disabled={busy || (!unlocked && (webPending || (surface === "native" && !price)))} onClick={() => void buy()}>
          {busy ? pick({ zh: "正在处理…", en: "Processing…" }) : cta}
        </button>
        <button className="btn ghost" onClick={() => go({ name: "chapter", id: "loom" })}>
          {pick({ zh: "体验免费注意力实验", en: "Try the free attention experiment" })}
        </button>
      </div>
      {surface === "native" && (
        <p className="note" style={{ marginTop: 16 }}>
          <button className="text-link" disabled={busy} onClick={() => void restore()}>
            {pick({ zh: "恢复购买", en: "Restore purchases" })}
          </button>
        </p>
      )}
      {err && <p className="pay-err" role="alert">{err}</p>}
      {unlocked && <p className="note">{pick({ zh: "当前：已解锁。", en: "Current status: unlocked." })}</p>}
    </div>
  );
}
