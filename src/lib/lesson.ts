import { useCallback, useEffect, useRef, useState } from "react";
import type { Bi } from "../types";

/** Semantic event emitted by a lab when the user interacts with it. */
export type LabEvent = { type: string } & Record<string, unknown>;

export type LabProps = { onEvent?: (e: LabEvent) => void };

export type ReadStep = {
  kind: "read";
  id: string;
  body: Bi;
};

export type DoStep = {
  kind: "do";
  id: string;
  body: Bi;
  /** Event type this step waits for. */
  event: string;
  match?: (e: LabEvent) => boolean;
  /** Require N matching events (ignores the ledger of past events). */
  times?: number;
  hint?: Bi;
  /** Takeaway shown once the goal is met. */
  done: Bi;
};

export type QuizStep = {
  /** predict: answer reveals truth either way; check: must answer correctly to pass. */
  kind: "predict" | "check";
  id: string;
  body: Bi;
  choices: Bi[];
  answer: number;
  why: Bi;
};

export type LessonStep = ReadStep | DoStep | QuizStep;

export type Lesson = {
  steps: LessonStep[];
  idx: number;
  step: LessonStep | null;
  total: number;
  finished: boolean;
  met: boolean;
  hits: number;
  picked: number | null;
  revealed: boolean;
  wrong: boolean;
  advance: () => void;
  pickChoice: (i: number) => void;
  onLabEvent: (e: LabEvent) => void;
  restart: () => void;
};

export function useLesson(steps: LessonStep[], onFinish: () => void, startAt = 0): Lesson {
  const [idx, setIdx] = useState(() => Math.min(Math.max(0, startAt), steps.length));
  const [met, setMet] = useState(false);
  const [hits, setHits] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [wrong, setWrong] = useState(false);
  const ledger = useRef(new Map<string, LabEvent>());
  const hitsRef = useRef(0);

  const finished = idx >= steps.length;
  const step = finished ? null : steps[idx]!;

  // A goal may already be satisfied by something the user did while exploring.
  useEffect(() => {
    const s = steps[idx];
    if (s?.kind === "do" && !s.times) {
      const last = ledger.current.get(s.event);
      if (last && (s.match?.(last) ?? true)) setMet(true);
    }
  }, [idx, steps]);

  const onLabEvent = useCallback(
    (e: LabEvent) => {
      ledger.current.set(e.type, e);
      const s = steps[idx];
      if (!s || s.kind !== "do" || met) return;
      if (e.type !== s.event) return;
      if (s.match && !s.match(e)) return;
      if (s.times) {
        hitsRef.current += 1;
        setHits(hitsRef.current);
        if (hitsRef.current >= s.times) setMet(true);
      } else {
        setMet(true);
      }
    },
    [steps, idx, met],
  );

  function resetStepState() {
    setMet(false);
    hitsRef.current = 0;
    setHits(0);
    setPicked(null);
    setRevealed(false);
    setWrong(false);
  }

  function advance() {
    resetStepState();
    const next = idx + 1;
    setIdx(next);
    if (next >= steps.length) onFinish();
  }

  function pickChoice(i: number) {
    const s = steps[idx];
    if (!s || (s.kind !== "predict" && s.kind !== "check") || revealed) return;
    setPicked(i);
    if (s.kind === "predict" || i === s.answer) {
      setRevealed(true);
      setWrong(false);
    } else {
      setWrong(true);
    }
  }

  function restart() {
    resetStepState();
    setIdx(0);
  }

  return {
    steps,
    idx,
    step,
    total: steps.length,
    finished,
    met,
    hits,
    picked,
    revealed,
    wrong,
    advance,
    pickChoice,
    onLabEvent,
    restart,
  };
}
