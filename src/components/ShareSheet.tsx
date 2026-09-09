import { feedback } from "../lib/feedback";
import { pick, useLang } from "../lib/i18n";
import { APP_WEB_URL } from "../lib/product";
import type { Bi } from "../types";

export function ShareSheet({
  layer,
  title,
  onClose,
}: {
  layer: string;
  title: Bi;
  onClose: () => void;
}) {
  const currentLang = useLang();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const titleText = pick(title);
  const shareUrl = `${APP_WEB_URL}?lang=${currentLang}#/chapter/loom`;
  const invitation = pick({ zh: "免费试试注意力实验：打开/关闭因果掩码，观察哪些位置可以互相取信息。", en: "Try the free attention experiment: turn the causal mask on or off to see which positions can draw information from each other." });
  const text = `残差流 Residual Stream · ${pick({ zh: `完成第 ${layer} 课「${titleText}」`, en: `Completed lesson ${layer}: ${titleText}` })}\n${invitation}\n${shareUrl}`;

  async function share() {
    setBusy(true);
    setMessage(null);
    setFailed(false);
    try {
      if (navigator.share) {
        await navigator.share({ title: pick({ zh: "残差流", en: "Residual Stream" }), text });
        onClose();
      } else {
        await navigator.clipboard.writeText(text);
        setMessage(pick({ zh: "分享文字和链接已复制。", en: "Share text and link copied." }));
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        setMessage(pick({ zh: "已取消分享。", en: "Sharing cancelled." }));
      } else {
        setFailed(true);
        setMessage(pick({ zh: "暂时无法分享，可长按下方链接复制。", en: "Sharing failed. You can copy the link below manually." }));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="sheet-back" role="dialog" aria-modal="true" aria-labelledby="share-title">
      <div className="sheet">
        <p className="kicker">{pick({ zh: "分享学习进度", en: "Share your progress" })}</p>
        <h2 id="share-title">{pick({ zh: "这一课完成了。", en: "Lesson completed." })}</h2>
        <div className="share-card">
          <span className="share-layer">{layer}</span>
          <strong>{titleText}</strong>
          <p>{pick({ zh: "用交互实验理解 Transformer。", en: "Explore Transformers through interactive experiments." })}</p>
        </div>
        {message && <p className={failed ? "pay-err" : "note"} role={failed ? "alert" : "status"}>{message}</p>}
        <p className="note"><a href={shareUrl} target="_blank" rel="noreferrer">{shareUrl}</a></p>
        <div className="cta-row">
          <button className="btn gold" disabled={busy} onClick={() => void share()}>
            {pick({ zh: "分享", en: "Share" })}
          </button>
          <button
            className="btn ghost"
            onClick={() => {
              feedback.tap();
              onClose();
            }}
          >
            {pick({ zh: "继续学习", en: "Keep learning" })}
          </button>
        </div>
      </div>
    </div>
  );
}
import { useState } from "react";
