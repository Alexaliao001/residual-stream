import { useState } from "react";
import { pick, useLang } from "../lib/i18n";
import type { LabProps } from "../lib/lesson";

type Cfg = { d: number; n: number; h: number; ff: number; vocab: number };

function totalB(c: Cfg): number {
  const attn = 4 * c.d * c.d * c.n;
  const ffn = 3 * c.d * c.ff * c.n;
  const emb = c.vocab * c.d;
  return (attn + ffn + emb) / 1e9;
}

export function ModernLab({ onEvent }: LabProps) {
  useLang();
  const [cfg, setCfg] = useState<Cfg>({ d: 2048, n: 24, h: 16, ff: 5632, vocab: 32000 });

  function update(k: keyof Cfg, v: number) {
    const next = { ...cfg, [k]: v };
    setCfg(next);
    onEvent?.({ type: "dims-set", ...next, totalB: totalB(next) });
  }

  const attn = (4 * cfg.d * cfg.d * cfg.n) / 1e9;
  const ffn = (3 * cfg.d * cfg.ff * cfg.n) / 1e9;
  const emb = (cfg.vocab * cfg.d) / 1e9;
  const total = attn + ffn + emb;

  return (
    <div>
      <div className="compare">
        <div className="col">
          <h4>{pick({ zh: "2017 原版", en: "2017 original" })}</h4>
          <p>Encoder-Decoder · sinusoidal PE · Post-LN · ReLU FFN · full multi-head</p>
        </div>
        <div className="col">
          <h4>{pick({ zh: "Llama / Qwen 系", en: "Llama / Qwen line" })}</h4>
          <p>Decoder-only · RoPE · Pre-RMSNorm · SwiGLU · GQA · optional MoE</p>
        </div>
      </div>
      <p className="note" style={{ marginTop: 12 }}>
        {pick({
          zh: `粗算参数（假设绑定输入/输出词表，忽略 norm 与 GQA 折扣）。头数 ${cfg.h} 只影响 dₖ = d/h = ${(cfg.d / cfg.h).toFixed(2)}，不改 QKVO 的 4d²；标准等宽头要求 d 能被 h 整除。`,
          en: `Rough parameter math (assuming tied input/output embeddings; ignoring norms and the GQA discount). Heads ${cfg.h} only affect dₖ = d/h = ${(cfg.d / cfg.h).toFixed(2)}; QKVO stays 4d²; standard equal-width heads require d to be divisible by h.`,
        })}
      </p>
      <div className="lab-toolbar">
        <label className="range">
          d {cfg.d}
          <input type="range" min={1024} max={8192} step={256} value={cfg.d} onChange={(e) => update("d", +e.target.value)} />
        </label>
        <label className="range">
          {pick({ zh: "层", en: "Layers" })} {cfg.n}
          <input type="range" min={8} max={80} value={cfg.n} onChange={(e) => update("n", +e.target.value)} />
        </label>
        <label className="range">
          {pick({ zh: "头", en: "Heads" })} {cfg.h}
          <input type="range" min={8} max={64} value={cfg.h} onChange={(e) => update("h", +e.target.value)} />
        </label>
        <label className="range">
          d_ff {cfg.ff}
          <input type="range" min={2048} max={28160} step={256} value={cfg.ff} onChange={(e) => update("ff", +e.target.value)} />
        </label>
        <label className="range">
          {pick({ zh: "词表", en: "Vocab" })} {cfg.vocab}
          <input type="range" min={16000} max={155000} step={1000} value={cfg.vocab} onChange={(e) => update("vocab", +e.target.value)} />
        </label>
      </div>
      <p className="formula">
        Attn ≈ {attn.toFixed(2)}B · FFN(SwiGLU) ≈ {ffn.toFixed(2)}B · Embed ≈ {emb.toFixed(2)}B
        <br />
        {pick({ zh: "合计约", en: "Total ≈" })} <b>{total.toFixed(2)}B</b>
      </p>
    </div>
  );
}
