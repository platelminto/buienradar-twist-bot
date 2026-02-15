# Rain Bot

Twist bot that posts Buienradar rain forecasts for the Delft office on work days. Runs on Cloudflare Workers.

## Setup

### 1. Twist integration

Go to the [Twist integration console](https://twist.com/app_console) and create a **General** integration:

- **Thread Updates** — install on your weather thread. Copy the `post_data_url` from the redirect — that's your `TWIST_WEBHOOK_URL`.
- **Bot** — set the outgoing webhook URL to `https://<your-worker>.workers.dev/bot/weather`. Message the bot to get a live forecast.

### 2. Install

```bash
npm install
```

### 3. Configure

Copy `.dev.vars.example` to `.dev.vars` and fill in your values:

```
TWIST_WEBHOOK_URL=https://twist.com/api/v3/integration_incoming/post_data?install_id=XXX&install_token=XXX
LATITUDE=52.37
LONGITUDE=4.90
COMMUTE_MINUTES=10
```

`.dev.vars` is used by `wrangler dev` for local development (like `.env`). It's gitignored.

### 4. Test locally

```bash
npx wrangler dev
```

In another terminal:

```bash
# Health check
curl http://localhost:8787/health

# Bot endpoint
curl -X POST http://localhost:8787/bot/weather

# Simulate cron trigger
curl http://localhost:8787/__scheduled
```

### 5. Set secrets (once)

Cloudflare Workers doesn't read `.dev.vars` — you set env vars as secrets. This only needs to be done once (or when values change):

```bash
npx wrangler secret put TWIST_WEBHOOK_URL
npx wrangler secret put LATITUDE
npx wrangler secret put LONGITUDE
npx wrangler secret put COMMUTE_MINUTES
```

Each command prompts you to paste the value.

### 6. Deploy

```bash
npx wrangler deploy
```

## What it does

| What | When |
|---|---|
| Posts forecast to Twist thread | 15:00 and 16:30 Amsterdam time on Mon/Tue/Thu |
| Message the bot | Anytime, live forecast |

- If it's dry: short "no rain" message, no chart
- If there's rain: shows dry windows for your commute + ASCII chart
- Buienradar gives ~2 hours of data, so the 15:00 run covers until ~17:00 and the 16:30 run covers until ~18:30

## Config

| Var | Default | |
|---|---|---|
| `TWIST_WEBHOOK_URL` | (required) | Thread Updates `post_data_url` |
| `LATITUDE` | `52.37` | |
| `LONGITUDE` | `4.90` | |
| `COMMUTE_MINUTES` | `10` | Minutes needed for commute |

Work days (Mon/Tue/Thu) and post times (15:00, 16:30) are set via cron triggers in `wrangler.toml`. DST is handled automatically — all 4 possible UTC offsets are registered and the handler checks Amsterdam local time before posting.
