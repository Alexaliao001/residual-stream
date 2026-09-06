import { APP_STORE_RELEASED, APP_STORE_URL, APP_WEB_URL } from "../lib/product";
import { restoreLifetime } from "../lib/iap";
import { pick, useLang } from "../lib/i18n";
import { isNativeApp } from "../lib/native";
import { clearLocalData } from "../lib/progress";
import { go } from "../lib/router";
import { useState } from "react";

export function Settings({
  onCleared,
}: {
  onCleared: () => void;
}) {
  useLang();
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function restore() {
    setBusy(true);
    setMsg(null);
    try {
      const r = await restoreLifetime();
      setMsg(
        r.ok
          ? pick({ zh: "已恢复。其余层解开了。", en: "Restored. The remaining layers are open." })
          : (r.message ?? pick({ zh: "没有找到购买。", en: "No purchase found." })),
      );
    } finally {
      setBusy(false);
    }
  }

  function wipe() {
    if (
      !confirm(
        pick({
          zh: "清掉本机进度和身份。内购解锁会留下。",
          en: "Wipe local progress and identity. Your in-app unlock stays.",
        }),
      )
    )
      return;
    clearLocalData();
    onCleared();
    go({ name: "onboarding" });
  }

  return (
    <div className="gate">
      <p className="kicker">{pick({ zh: "本机", en: "This device" })}</p>
      <h1>{pick({ zh: "设置", en: "Settings" })}</h1>
      <p className="lede">
        {pick({ zh: "没有账户。进度只在这台设备上。", en: "No account. Progress lives on this device only." })}
      </p>
      <div className="settings-list">
        {isNativeApp() && (
          <button className="set-row" disabled={busy} onClick={() => void restore()}>
            {pick({ zh: "恢复购买", en: "Restore purchases" })}
          </button>
        )}
        <button className="set-row" onClick={() => go({ name: "privacy" })}>
          {pick({ zh: "隐私政策", en: "Privacy policy" })}
        </button>
        <button className="set-row" onClick={() => go({ name: "terms" })}>
          {pick({ zh: "使用条款", en: "Terms of use" })}
        </button>
        <a className="set-row" href={`${APP_WEB_URL}support.html`} target="_blank" rel="noreferrer">
          {pick({ zh: "帮助与反馈", en: "Help and feedback" })}
        </a>
        {APP_STORE_RELEASED && <a className="set-row" href={APP_STORE_URL} target="_blank" rel="noreferrer">
          {pick({ zh: "App Store 页", en: "App Store page" })}
        </a>}
        <button className="set-row danger" onClick={wipe}>
          {pick({ zh: "清除本机进度", en: "Erase local progress" })}
        </button>
      </div>
      {msg && <p className="note">{msg}</p>}
      <p className="note">
        {pick({
          zh: "删除 App 也会清掉进度。我们不保存账号，所以没有「删除账户」这一步。",
          en: "Deleting the app also erases progress. We keep no accounts, so there is no “delete account” step.",
        })}
      </p>
    </div>
  );
}

export function Privacy() {
  useLang();
  return (
    <div className="legal">
      <p className="kicker">{pick({ zh: "法律", en: "Legal" })}</p>
      <h1>{pick({ zh: "隐私政策", en: "Privacy Policy" })}</h1>
      <p>{pick({ zh: "更新日期：2026-09-07", en: "Updated: 2026-09-07" })}</p>
      <p>
        {pick({
          zh: "「残差流」在设备上运行。当前版本不创建账户，也不向我们的服务器上传学习进度。",
          en: "Residual Stream runs on your device. The current version creates no account and uploads no learning progress to our servers.",
        })}
      </p>
      <h2>{pick({ zh: "收集什么", en: "What we collect" })}</h2>
      <ul>
        <li>
          {pick({
            zh: "学习进度、首次测验结果、已有身份选择、音乐开关：只存在本机。",
            en: "Learning progress, first assessment result, any saved identity choice, and music preference stay on this device.",
          })}
        </li>
        <li>
          {pick({
            zh: "内购由 Apple 处理。本机缓存解锁状态，并通过 Apple 查询和恢复有效购买。",
            en: "Apple handles purchases. We cache unlock status on the device and use Apple to check and restore valid purchases.",
          })}
        </li>
        <li>
          {pick({
            zh: "无广告 SDK，无跨 App 追踪，无 ATT 弹窗。字体随包装入，不访问 Google Fonts。",
            en: "No ad SDKs, no cross-app tracking, no ATT prompt. Fonts ship inside the app; we never call Google Fonts.",
          })}
        </li>
      </ul>
      <h2>{pick({ zh: "你怎么删", en: "How you delete" })}</h2>
      <p>
        {pick({
          zh: "设置 → 清除本机进度。或删除 App。若日后加入账户，设置里会提供删除账户。",
          en: "Settings → Erase local progress. Or delete the app. If accounts ever exist, account deletion will appear in Settings.",
        })}
      </p>
      <h2>{pick({ zh: "联系", en: "Contact" })}</h2>
      <p>
        <a href={`${APP_WEB_URL}support.html`}>{pick({ zh: "帮助与反馈", en: "Help and feedback" })}</a>
      </p>
    </div>
  );
}

export function Terms() {
  useLang();
  return (
    <div className="legal">
      <p className="kicker">{pick({ zh: "法律", en: "Legal" })}</p>
      <h1>{pick({ zh: "使用条款", en: "Terms of Use" })}</h1>
      <p>
        {pick({
          zh: "终身解锁是非消耗型内购，一次买断其余九节课与练习测验。退款按 Apple 的标准政策，我们无法在 App 内另行办理。",
          en: "The lifetime unlock is a non-consumable in-app purchase, buying the remaining nine lessons and practice assessment once. Refunds follow Apple’s standard policy; we cannot process them inside the app.",
        })}
      </p>
      <p>
        {pick({
          zh: "内容用于学习 decoder-only Transformer，不构成就业承诺，也不提供模型权重或可商用 API。",
          en: "The content teaches decoder-only Transformers. It makes no employment promise and ships no model weights or commercial API.",
        })}
      </p>
      <p>
        {pick({
          zh: "前四节课免费。付费课程通过 iPhone App 内的 Apple 内购解锁；网页不提供购买。",
          en: "The first four lessons are free. Paid lessons unlock through Apple in-app purchase inside the iPhone app; the web does not sell purchases.",
        })}
      </p>
    </div>
  );
}
