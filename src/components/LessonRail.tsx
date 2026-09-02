import { burstAt } from "./BurstLayer";
import { feedback } from "../lib/feedback";
import { pick, useLang } from "../lib/i18n";
import type { Lesson, LessonStep } from "../lib/lesson";
import { spotlight } from "../lib/spotlight";
import type { Bi } from "../types";

const KIND_LABEL: Record<LessonStep["kind"], Bi> = {
  read: { zh: "看一眼", en: "Look" },
  do: { zh: "动手", en: "Do" },
  predict: { zh: "先猜", en: "Guess first" },
  check: { zh: "过关", en: "Pass" },
};

function ActiveStep({ lesson }: { lesson: Lesson }) {
  useLang();
  const s = lesson.step!;
  return (
    <div className={`now now-${s.kind}`} aria-live="polite">
      <div className="now-head">
        <span className="step-kind">
          {pick(KIND_LABEL[s.kind])}
          <em>
            {lesson.idx + 1}/{lesson.total}
          </em>
        </span>
        {s.kind === "do" && !lesson.met && (
          <span className="wait-pill">
            <i className="wait-dot" />
            {s.times ? `${lesson.hits}/${s.times}` : pick({ zh: "在等你", en: "waiting" })}
          </span>
        )}
        {s.kind === "do" && lesson.met && <span className="wait-pill ok">{pick({ zh: "做到了", en: "done" })}</span>}
      </div>
      <p className="step-body">
        {s.kind === "do" ? (
          <button
            type="button"
            className="cue"
            onClick={() => {
              feedback.tap();
              spotlight();
            }}
            aria-label={pick({ zh: "跳到台面", en: "Jump to the bench" })}
          >
            {pick(s.body)}
          </button>
        ) : (
          pick(s.body)
        )}
      </p>

      {s.kind === "read" && (
        <button
          className="btn gold"
          onClick={() => {
            feedback.tap();
            lesson.advance();
          }}
        >
          {pick({ zh: "开始拧", en: "Start" })}
        </button>
      )}

      {s.kind === "do" &&
        (lesson.met ? (
          <>
            <p className="done-note">{pick(s.done)}</p>
            <button
              className="btn gold"
              onClick={() => {
                feedback.tap();
                lesson.advance();
              }}
            >
              {pick({ zh: "下一步", en: "Next" })}
            </button>
          </>
        ) : (
          <>
            {s.hint && <p className="note">{pick(s.hint)}</p>}
            <p className="wait-note">{pick({ zh: "就在下面的台面上做。", en: "Do it on the bench below." })}</p>
          </>
        ))}

      {(s.kind === "predict" || s.kind === "check") && (
        <div className="now-choices">
          {s.choices.map((c, i) => {
            let cls = "choice";
            if (lesson.revealed && i === s.answer) cls += " good answer-good";
            else if (i === lesson.picked && (lesson.wrong || (lesson.revealed && i !== s.answer)))
              cls += " bad answer-bad";
            return (
              <button
                key={i}
                className={cls}
                disabled={lesson.revealed}
                onClick={(e) => {
                  if (s.kind === "predict") {
                    feedback.tap();
                    if (i === s.answer) {
                      window.setTimeout(() => {
                        feedback.success();
                        burstAt(e.currentTarget);
                      }, 160);
                    }
                  } else if (i === s.answer) {
                    feedback.success();
                    burstAt(e.currentTarget);
                  } else feedback.error();
                  lesson.pickChoice(i);
                }}
              >
                {pick(c)}
              </button>
            );
          })}
          {lesson.wrong && <p className="note">{pick({ zh: "还不对。答案就在台面的现象里。", en: "Not yet. The answer lives in the phenomenon on the bench." })}</p>}
          {lesson.revealed && (
            <>
              <p className="why">{pick(s.why)}</p>
              {s.kind === "predict" && lesson.picked !== s.answer && (
                <p className="note">
                  {pick({ zh: "猜错不扣分——先押注，比直接读答案记得住。", en: "Wrong guesses cost nothing — betting first sticks better than reading the answer." })}
                </p>
              )}
              <button
                className="btn gold"
                onClick={() => {
                  feedback.tap();
                  lesson.advance();
                }}
              >
                {pick({ zh: "下一步", en: "Next" })}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export function LessonRail({ lesson }: { lesson: Lesson }) {
  useLang();
  return (
    <div className="rail">
      <ol className="seq" aria-label={pick({ zh: "本课进度", en: "Lesson progress" })}>
        {lesson.steps.map((s, i) => {
          const state = i < lesson.idx ? "done" : i === lesson.idx ? "here" : "todo";
          return (
            <li key={s.id} className={state} title={`${pick(KIND_LABEL[s.kind])}：${pick(s.body)}`}>
              <span className="seq-tick" />
            </li>
          );
        })}
      </ol>
      {!lesson.finished && <ActiveStep lesson={lesson} />}
    </div>
  );
}
