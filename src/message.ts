import type { PrecipitationEntry } from "./types";
import { buildChart } from "./chart";
import { findDryWindows } from "./dry-windows";

function timeStrToMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(":").map(Number);
  return h * 60 + m;
}

export function buildMessage(
  entries: PrecipitationEntry[],
  commuteMinutes: number
): string {
  const firstTime = entries[0].timeStr;
  const lastTime = entries[entries.length - 1].timeStr;
  const range = `${firstTime}\u2013${lastTime}`;
  const link = `[buienradar.nl](https://www.buienradar.nl) \u2014 Delft office`;

  const hasRain = entries.some((e) => e.mm > 0);

  if (!hasRain) {
    return `\u2600\uFE0F **No rain expected** between ${range}. Leave whenever you like!\n${link}`;
  }

  const parts: string[] = [];
  const dry = findDryWindows(entries, commuteMinutes);

  if (dry.length > 0) {
    parts.push(
      `\uD83C\uDF26\uFE0F **Rain expected** between ${range}, ` +
        `but there are dry slots for your ${commuteMinutes}-min commute:`
    );
    for (let i = 0; i < dry.length; i++) {
      const w = dry[i];
      parts.push(
        `  **${i + 1}.** Leave at **${w.startStr}** ` +
          `(dry until ${w.endStr}, ~${w.durationMinutes} min)`
      );
    }
    parts.push(`\n\uD83D\uDC49 **Leave at ${dry[0].startStr}**`);
  } else {
    const rainEntries = entries.filter((e) => e.mm > 0);
    const lightest = rainEntries.reduce((a, b) => (a.mm <= b.mm ? a : b));
    parts.push(
      `\uD83C\uDF27\uFE0F **Rain the whole window** (${range}). ` +
        `No dry gap for ${commuteMinutes} min.\n` +
        `\uD83C\uDF02 Lightest at **${lightest.timeStr}** ` +
        `(${lightest.mm} mm/h) \u2014 grab your umbrella!`
    );
  }

  parts.push("");
  parts.push("```");
  parts.push(`Rain forecast ${range}`);
  parts.push(buildChart(entries));
  parts.push("```");
  parts.push(link);

  return parts.join("\n");
}
