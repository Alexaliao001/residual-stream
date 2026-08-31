import { feedback } from "../lib/feedback";
import { pick, useLang } from "../lib/i18n";
import { identityCopy } from "../lib/product";
import type { Bi, Identity } from "../types";

export function ShareSheet({
  layer,
  title,
  identity,
  onClose,
}: {
  layer: string;
  title: Bi;
  identity: Identity | null;
  onClose: () => void;
}) {
  useLang();
  const echo = pick(identityCopy(identity).echo);
  const titleText = pick(title);
  const text = `残差流 Residual Stream · ${pick({ zh: `点亮 ${layer}「${titleText}」`, en: `Lit layer ${layer}: ${titleText}` })}\n${echo}\nhttps://residual-stream.app`;

  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({ title: pick({ zh: "残差流", en: "Residual Stream" }), text });
      } else {
        await navigator.clipboard.writeText(text);
        alert(pick({ zh: "已复制。发给一个会问注意力的人。", en: "Copied. Send it to someone who asks about attention." }));
      }
    } catch {
      /* user cancelled */
    }
    onClose();
  }

  return (
    <div className="sheet-back" role="dialog" aria-labelledby="share-title">
      <div className="sheet">
        <p className="kicker">{pick({ zh: "手艺，不是证书", en: "Craft, not a certificate" })}</p>
        <h2 id="share-title">{pick({ zh: "这一层点亮了。", en: "This layer is lit." })}</h2>
        <div className="share-card">
          <span className="share-layer">{layer}</span>
          <strong>{titleText}</strong>
          <p>{echo}</p>
        </div>
        <div className="cta-row">
          <button className="btn gold" onClick={() => void share()}>
            {pick({ zh: "发给一个人", en: "Send to a friend" })}
          </button>
          <button
            className="btn ghost"
            onClick={() => {
              feedback.tap();
              onClose();
            }}
          >
            {pick({ zh: "继续拧", en: "Keep twisting" })}
          </button>
        </div>
      </div>
    </div>
  );
}
