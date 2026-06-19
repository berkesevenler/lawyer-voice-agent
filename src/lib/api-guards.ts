import { env } from "@/lib/env";
import { NextResponse, type NextRequest } from "next/server";

export function toolUnauthorized(): NextResponse {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

/**
 * Verifies the Bearer secret on ElevenLabs server-tool and personalization
 * webhooks. Configure it as an `Authorization: Bearer <secret>` request header
 * on each tool / the conversation-initiation webhook in the ElevenLabs dashboard.
 */
export function verifyToolRequest(req: NextRequest): boolean {
  const secret = env.ELEVENLABS_TOOL_SECRET();
  if (!secret) return true;
  const raw = req.headers.get("authorization")?.trim();
  if (!raw) return false;
  const m = /^Bearer\s+/i.exec(raw);
  if (!m) return false;
  const token = raw.slice(m[0].length).trim();
  return token === secret;
}

export function verifyCronRequest(req: NextRequest): boolean {
  const secret = env.CRON_SECRET();
  if (!secret) return process.env.NODE_ENV === "development";
  const h = req.headers.get("authorization");
  return h === `Bearer ${secret}`;
}
