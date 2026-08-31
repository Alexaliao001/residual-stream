import { GLOSSARY } from "../data/glossary";
import { pick, useLang } from "../lib/i18n";

export function Glossary() {
  useLang();
  return (
    <div>
      <div className="chapter-head">
        <div className="kicker">Parts list</div>
        <h1>{pick({ zh: "先认零件。", en: "Name the parts first." })}</h1>
        <p className="lede">
          {pick({
            zh: "英文留着——论文和模型卡都这么写。点完再进台面。",
            en: "Keep the English — papers and model cards write it that way. Tap through, then hit the bench.",
          })}
        </p>
      </div>
      <div className="gloss-list">
        {GLOSSARY.map((g) => (
          <article key={g.term} className="gloss-item">
            <strong>{g.term}</strong>
            <span className="en">{g.en}</span>
            <p>{pick(g.def)}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
