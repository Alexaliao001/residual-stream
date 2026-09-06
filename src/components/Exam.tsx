import { EXAM } from "../data/exam";
import { pick, useLang } from "../lib/i18n";
import { Quiz } from "./Quiz";

export function Exam({
  onPass,
  firstAttempt,
}: {
  onPass: (correct: number, total: number) => void;
  firstAttempt?: { correct: number; total: number; at: string };
}) {
  useLang();
  return (
    <div>
      <div className="chapter-head">
        <div className="kicker">Last layer</div>
        <h1>{pick({ zh: "综合练习", en: "Practice quiz" })}</h1>
        <p className="lede">
          {pick({
            zh: "十道新情境题：判断掩码、计算残差、改变 Value。首次提交后会展示解释，可以再练习；分数只代表这次作答。",
            en: "Ten scenarios: inspect a mask, calculate residuals, and change a Value. Submit to see explanations, then practice again. The score describes this attempt.",
          })}
        </p>
      </div>
      {firstAttempt && (
        <p className="note">{pick({
          zh: `首次提交：${firstAttempt.correct}/${firstAttempt.total}。后续练习不会覆盖这个记录。`,
          en: `First submission: ${firstAttempt.correct}/${firstAttempt.total}. Later practice will not overwrite this record.`,
        })}</p>
      )}
      <Quiz questions={EXAM} onPass={onPass} />
    </div>
  );
}
