import { env } from "@/lib/env";
import { upsertCallFromWebhook } from "@/lib/dental-db";
import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

/** ElevenLabs post-call webhooks run on Node (crypto + raw body). */
export const runtime = "nodejs";

/**
 * Verifies the `ElevenLabs-Signature` header (`t=<unix>,v0=<hex hmac>`).
 * The signed payload is `${timestamp}.${rawBody}` hashed with HMAC-SHA256.
 * @see https://elevenlabs.io/docs/agents-platform/workflows/post-call-webhooks
 */
function verifySignature(rawBody: string, header: string, secret: string): boolean {
  if (!header) return false;
  const parts: Record<string, string> = {};
  for (const segment of header.split(",")) {
    const idx = segment.indexOf("=");
    if (idx === -1) continue;
    parts[segment.slice(0, idx).trim()] = segment.slice(idx + 1).trim();
  }
  const t = parts["t"];
  const v0 = parts["v0"];
  if (!t || !v0) return false;

  // Reject stale signatures (replay protection): 30 minute tolerance.
  const ts = parseInt(t, 10);
  if (Number.isNaN(ts) || Math.abs(Date.now() / 1000 - ts) > 60 * 30) {
    return false;
  }

  const expected = createHmac("sha256", secret).update(`${t}.${rawBody}`).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(v0);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(req: NextRequest) {
  const rawBody = await req.text();

  const secret = env.ELEVENLABS_WEBHOOK_SECRET();
  if (secret) {
    const header = req.headers.get("elevenlabs-signature") ?? "";
    if (!verifySignature(rawBody, header, secret)) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }
  }

  let body: {
    type?: string;
    data?: Parameters<typeof upsertCallFromWebhook>[0];
  };
  try {
    body = JSON.parse(rawBody) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (body.type === "post_call_transcription" && body.data) {
    await upsertCallFromWebhook(body.data);
  }
  return new NextResponse(null, { status: 204 });
}
