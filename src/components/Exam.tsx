import { EXAM } from "../data/exam";
import { pick, useLang } from "../lib/i18n";
import { Quiz } from "./Quiz";

export function Exam({
  onPass,
}: {
  onPass: (correct: number, total: number) => void;
}) {
  useLang();
  return (
    <div>
      <div className="chapter-head">
        <div className="kicker">Last layer</div>
        <h1>{pick({ zh: "毕业考", en: "Final Exam" })}</h1>
        <p className="lede">
          {pick({
            zh: "十道判断。不考背符号，考你换一套说法还能不能认出同一块积木。",
            en: "Ten judgments. No memorizing symbols — can you recognize the same block under a different phrasing?",
          })}
        </p>
      </div>
      <Quiz questions={EXAM} onPass={onPass} />
    </div>
  );
}
