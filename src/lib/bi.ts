import type { Bi } from "../types";

/** Compact bilingual literal helper for data files. */
export const b = (zh: string, en: string): Bi => ({ zh, en });
