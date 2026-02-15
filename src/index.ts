import type { Env } from "./types";
import { fetchPrecipitation, getAmsterdamTime } from "./buienradar";
import { buildMessage } from "./message";
import { postToTwist } from "./twist";

/** The two Amsterdam local times we want to post at. */
const SCHEDULED_TIMES: Array<{ hour: number; minute: number }> = [
  { hour: 15, minute: 0 },
  { hour: 16, minute: 30 },
];

function isScheduledTime(hour: number, minute: number): boolean {
  return SCHEDULED_TIMES.some((t) => t.hour === hour && t.minute === minute);
}

async function handleForecast(env: Env): Promise<Response> {
  const entries = await fetchPrecipitation(env.LATITUDE, env.LONGITUDE);

  if (entries.length === 0) {
    return Response.json({
      content: "\u26A0\uFE0F Could not fetch Buienradar right now. Check https://buienradar.nl",
    });
  }

  const commuteMinutes = parseInt(env.COMMUTE_MINUTES, 10) || 10;
  const message = buildMessage(entries, commuteMinutes);
  return Response.json({ content: message });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/health") {
      return new Response("ok");
    }

    if (url.pathname === "/bot/weather" && request.method === "POST") {
      return handleForecast(env);
    }

    return new Response("Not found", { status: 404 });
  },

  async scheduled(_controller: ScheduledController, env: Env, _ctx: ExecutionContext): Promise<void> {
    const { hour, minute } = getAmsterdamTime();

    if (!isScheduledTime(hour, minute)) {
      console.log(`Skipping: Amsterdam time is ${hour}:${String(minute).padStart(2, "0")}, not a target time`);
      return;
    }

    console.log(`Triggered at Amsterdam time ${hour}:${String(minute).padStart(2, "0")}`);

    const entries = await fetchPrecipitation(env.LATITUDE, env.LONGITUDE);

    if (entries.length === 0) {
      await postToTwist(
        env.TWIST_WEBHOOK_URL,
        "\u26A0\uFE0F Could not fetch Buienradar. Check https://buienradar.nl"
      );
      return;
    }

    const commuteMinutes = parseInt(env.COMMUTE_MINUTES, 10) || 10;
    const message = buildMessage(entries, commuteMinutes);
    await postToTwist(env.TWIST_WEBHOOK_URL, message);
  },
} satisfies ExportedHandler<Env>;
