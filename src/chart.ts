import type { PrecipitationEntry } from "./types";

const BAR_MAX_WIDTH = 20;
const SCALE_MAX = 10.0;

export function buildChart(entries: PrecipitationEntry[]): string {
  if (entries.length === 0) return "(no data)";

  const lines: string[] = [];

  for (const { timeStr, mm } of entries) {
    let bar: string;
    if (mm === 0) {
      bar = "\u00B7"; // ·
    } else {
      const block = mm < 1 ? "\u2591" : mm < 3 ? "\u2592" : mm < 6 ? "\u2593" : "\u2588";
      const n = Math.max(1, Math.round((mm / SCALE_MAX) * BAR_MAX_WIDTH));
      bar = block.repeat(n);
    }
    lines.push(`  ${timeStr} ${bar}`);
  }

  lines.push("");
  lines.push("  \u2591 <1  \u2592 1-3  \u2593 3-6  \u2588 >6 mm/h");

  return lines.join("\n");
}
