import { feedback } from "../lib/feedback";
import { pick, useLang } from "../lib/i18n";
import { IDENTITIES, type Identity } from "../lib/product";

export function Onboarding({
  onPick,
}: {
  onPick: (id: Identity) => void;
}) {
  useLang();
  return (
    <div className="gate">
      <p className="kicker">{pick({ zh: "先认自己", en: "Name yourself first" })}</p>
      <h1>
        {pick({
          zh: "你拧开模型，是为了哪一件事？",
          en: "Why are you twisting this model open?",
        })}
      </h1>
      <p className="lede">
        {pick({
          zh: "选一个。后面的按钮会跟着你变。不是问卷，是立场。",
          en: "Pick one. The buttons ahead shift with you. Not a survey — a stance.",
        })}
      </p>
      <div className="id-grid">
        {IDENTITIES.map((p) => (
          <button
            key={p.id}
            className="id-card"
            onClick={() => {
              feedback.select();
              onPick(p.id);
            }}
          >
            <strong>{pick(p.label)}</strong>
            <span>{pick(p.pitch)}</span>
            <em>{pick(p.cta)}</em>
          </button>
        ))}
      </div>
      <p className="note">
        {pick({
          zh: "选错了以后可以在目录里改。现在立刻进入预言机。",
          en: "You can change this later in the menu. Now, straight into the predictor.",
        })}
      </p>
    </div>
  );
}
