import type { PrecipitationEntry } from "./types";

/** Get current date/time components in Amsterdam timezone. */
function getAmsterdamNow(): { year: number; month: number; day: number; hour: number; minute: number } {
  const now = new Date();
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Amsterdam",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const parts = Object.fromEntries(
    fmt.formatToParts(now).map((p) => [p.type, p.value])
  );

  return {
    year: Number(parts.year),
    month: Number(parts.month) - 1, // JS months are 0-based
    day: Number(parts.day),
    hour: Number(parts.hour),
    minute: Number(parts.minute),
  };
}

/**
 * Build a Date object representing the given HH:MM in Amsterdam time today.
 * We compute the UTC offset for today in Amsterdam and adjust accordingly.
 */
function amsterdamTimeToDate(hour: number, minute: number): Date {
  const ams = getAmsterdamNow();

  // Create a date at midnight UTC for "today in Amsterdam"
  const midnightUtc = new Date(Date.UTC(ams.year, ams.month, ams.day, 0, 0, 0));

  // Find the Amsterdam UTC offset by comparing a known Amsterdam time to UTC
  // We use the formatter to get the hour at midnight UTC, then compute offset
  const fmtHour = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Amsterdam",
    hour: "2-digit",
    hour12: false,
  });
  const amsHourAtMidnightUtc = Number(
    fmtHour.formatToParts(midnightUtc).find((p) => p.type === "hour")!.value
  );
  // If Amsterdam shows 1 at midnight UTC → offset is +1; if 2 → +2
  const offsetHours = amsHourAtMidnightUtc; // CET=1, CEST=2

  return new Date(Date.UTC(ams.year, ams.month, ams.day, hour - offsetHours, minute, 0));
}

export function getAmsterdamTime(): { hour: number; minute: number } {
  const ams = getAmsterdamNow();
  return { hour: ams.hour, minute: ams.minute };
}

export async function fetchPrecipitation(
  latitude: string,
  longitude: string
): Promise<PrecipitationEntry[]> {
  const url = `https://gpsgadget.buienradar.nl/data/raintext/?lat=${latitude}&lon=${longitude}`;

  const resp = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!resp.ok) {
    console.error(`Buienradar returned ${resp.status}`);
    return [];
  }

  const raw = (await resp.text()).trim();
  if (!raw) {
    console.warn("Buienradar returned empty response");
    return [];
  }

  const ams = getAmsterdamNow();
  const nowDate = amsterdamTimeToDate(ams.hour, ams.minute);
  const oneHourAgo = new Date(nowDate.getTime() - 60 * 60 * 1000);

  const entries: PrecipitationEntry[] = [];

  for (const line of raw.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || !trimmed.includes("|")) continue;

    const [valStr, timeStr] = trimmed.split("|", 2);
    const val = parseInt(valStr, 10);
    const [h, m] = timeStr.split(":").map(Number);

    let t = amsterdamTimeToDate(h, m);
    // If the time is more than 1 hour in the past, it's for tomorrow
    if (t.getTime() < oneHourAgo.getTime()) {
      t = new Date(t.getTime() + 24 * 60 * 60 * 1000);
    }

    const mm = val === 0 ? 0 : Math.round(10 ** ((val - 109) / 32) * 100) / 100;

    entries.push({
      time: t,
      timeStr: `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`,
      mm,
    });
  }

  return entries;
}
