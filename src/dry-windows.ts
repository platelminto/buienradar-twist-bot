import type { PrecipitationEntry, DryWindow } from "./types";

export function findDryWindows(
  entries: PrecipitationEntry[],
  commuteMinutes: number
): DryWindow[] {
  if (entries.length === 0) return [];

  const windows: DryWindow[] = [];
  let dryStart: PrecipitationEntry | null = null;

  for (const entry of entries) {
    if (entry.mm === 0) {
      if (dryStart === null) dryStart = entry;
    } else {
      if (dryStart !== null) {
        const dur = (entry.time.getTime() - dryStart.time.getTime()) / 60_000;
        if (dur >= commuteMinutes) {
          windows.push({
            start: dryStart.time,
            startStr: dryStart.timeStr,
            end: entry.time,
            endStr: entry.timeStr,
            durationMinutes: Math.floor(dur),
          });
        }
        dryStart = null;
      }
    }
  }

  // Handle trailing dry period
  if (dryStart !== null) {
    const last = entries[entries.length - 1];
    const dur = (last.time.getTime() - dryStart.time.getTime()) / 60_000;
    if (dur >= commuteMinutes) {
      windows.push({
        start: dryStart.time,
        startStr: dryStart.timeStr,
        end: last.time,
        endStr: last.timeStr,
        durationMinutes: Math.floor(dur),
      });
    }
  }

  return windows;
}
