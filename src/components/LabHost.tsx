import type { LabEvent } from "../lib/lesson";
import type { LabId } from "../types";
import { BlockLab } from "../labs/BlockLab";
import { EmbedLab } from "../labs/EmbedLab";
import { GenerateLab } from "../labs/GenerateLab";
import { HeadsLab } from "../labs/HeadsLab";
import { LoomLab } from "../labs/LoomLab";
import { MaskLab } from "../labs/MaskLab";
import { ModernLab } from "../labs/ModernLab";
import { PredictLab } from "../labs/PredictLab";
import { QKVLab } from "../labs/QKVLab";
import { RopeLab } from "../labs/RopeLab";
import { SoftmaxLab } from "../labs/SoftmaxLab";
import { TokenLab } from "../labs/TokenLab";
import { TrainLab } from "../labs/TrainLab";

export function LabHost({
  id,
  onEvent,
}: {
  id: LabId;
  onEvent?: (e: LabEvent) => void;
}) {
  switch (id) {
    case "predict":
      return <PredictLab onEvent={onEvent} />;
    case "token":
      return <TokenLab onEvent={onEvent} />;
    case "embed":
      return <EmbedLab onEvent={onEvent} />;
    case "loom":
      return <LoomLab onEvent={onEvent} />;
    case "qkv":
      return <QKVLab onEvent={onEvent} />;
    case "softmax":
      return <SoftmaxLab onEvent={onEvent} />;
    case "mask":
      return <MaskLab onEvent={onEvent} />;
    case "heads":
      return <HeadsLab onEvent={onEvent} />;
    case "rope":
      return <RopeLab onEvent={onEvent} />;
    case "block":
      return <BlockLab onEvent={onEvent} />;
    case "generate":
      return <GenerateLab onEvent={onEvent} />;
    case "train":
      return <TrainLab onEvent={onEvent} />;
    case "modern":
      return <ModernLab onEvent={onEvent} />;
    default:
      return null;
  }
}
