export async function postToTwist(
  webhookUrl: string,
  message: string
): Promise<boolean> {
  if (!webhookUrl) {
    console.warn("TWIST_WEBHOOK_URL not set — skipping post");
    return false;
  }

  const resp = await fetch(webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content: message }),
    signal: AbortSignal.timeout(10_000),
  });

  if (!resp.ok) {
    console.error(`Failed to post to Twist: ${resp.status}`);
    return false;
  }

  console.log(`Posted to Twist (status ${resp.status})`);
  return true;
}
