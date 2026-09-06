import { useState } from "react";
import { feedback } from "../lib/feedback";
import { pick, useLang } from "../lib/i18n";
import type { Question } from "../types";

type Props = {
  questions: Question[];
  onPass: (correct: number, total: number) => void;
};

export function Quiz({ questions, onPass }: Props) {
  useLang();
  const [picked, setPicked] = useState<(number | null)[]>(() => questions.map(() => null));
  const [submitted, setSubmitted] = useState(false);
  const correct = picked.filter((p, i) => p === questions[i]!.answer).length;
  const allAnswered = picked.every((p) => p !== null);

  return (
    <section className="quiz" aria-labelledby="quiz-title">
      <h3 id="quiz-title">{pick({ zh: "情境练习", en: "Scenario practice" })}</h3>
      {questions.map((q, i) => (
        <div key={q.id} style={{ marginTop: 14 }}>
          <p>
            <b>
              {i + 1}. {pick(q.prompt)}
            </b>
          </p>
          {q.choices.map((c, ci) => {
            const sel = picked[i] === ci;
            let cls = "choice";
            if (submitted && ci === q.answer) cls += " good";
            else if (submitted && sel && ci !== q.answer) cls += " bad";
            return (
              <button
                key={ci}
                className={cls}
                aria-pressed={sel}
                disabled={submitted}
                onClick={() => {
                  if (submitted) return;
                  feedback.tap();
                  setPicked((prev) => {
                    const n = [...prev];
                    n[i] = ci;
                    return n;
                  });
                }}
              >
                {pick(c)}
              </button>
            );
          })}
          {submitted && <p className="why">{pick(q.why)}</p>}
        </div>
      ))}
      <div className="cta-row">
        {!submitted ? (
          <button
            className="btn gold"
            disabled={!allAnswered}
            onClick={() => {
              if (correct === questions.length) feedback.celebrate();
              else feedback.select();
              setSubmitted(true);
              onPass(correct, questions.length);
            }}
          >
            {pick({ zh: "核对", en: "Check" })}
          </button>
        ) : (
          <>
            <span className="stat">
              {correct}/{questions.length}
            </span>
            <button
              className="btn ghost"
              onClick={() => {
                setSubmitted(false);
                setPicked(questions.map(() => null));
              }}
            >
              {pick({ zh: "再练一次", en: "Practice again" })}
            </button>
          </>
        )}
      </div>
    </section>
  );
}
