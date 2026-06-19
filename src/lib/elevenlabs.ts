import { env } from "@/lib/env";
import { practiceDateVariables } from "@/lib/practice-datetime";
import { emptyAgentVariables, outboundDynamicHints } from "@/lib/call-overrides";

const ELEVENLABS_BASE = "https://api.elevenlabs.io";

/**
 * Thin wrapper around the ElevenLabs REST API.
 * One key (`xi-api-key`) authenticates the full STT + LLM + TTS pipeline.
 */
async function elevenlabsFetch<T>(
  path: string,
  init: RequestInit & { method: string },
): Promise<T> {
  const key = env.ELEVENLABS_API_KEY();
  if (!key.trim()) {
    throw new Error("ELEVENLABS_API_KEY is not set in the environment");
  }
  const res = await fetch(`${ELEVENLABS_BASE}${path}`, {
    ...init,
    headers: {
      "xi-api-key": key,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });
  const text = await res.text();
  if (!res.ok) {
    let detail: unknown = text;
    try {
      const parsed = JSON.parse(text) as {
        detail?: unknown;
        message?: unknown;
      };
      const d = parsed.detail as { message?: unknown } | string | undefined;
      detail =
        (typeof d === "object" && d ? d.message : d) ?? parsed.message ?? text;
    } catch {
      /* keep raw text */
    }
    throw new Error(
      `ElevenLabs ${init.method} ${path} failed (${res.status}): ${
        typeof detail === "string" ? detail : JSON.stringify(detail)
      }`,
    );
  }
  return (text ? (JSON.parse(text) as T) : ({} as T));
}

export type OutboundKind = "reminder" | "recall" | "followup";

/**
 * Places an outbound phone call through the Twilio number imported into ElevenLabs.
 * @see https://elevenlabs.io/docs/agents-platform/api-reference/twilio/outbound-call
 */
export async function startOutboundCall(params: {
  toNumber: string;
  kind: OutboundKind;
  variables: Record<string, string>;
}): Promise<{ call_id: string }> {
  const agentId = env.ELEVENLABS_AGENT_ID();
  const agentPhoneId = env.ELEVENLABS_AGENT_PHONE_NUMBER_ID();
  if (!agentId) {
    throw new Error("ELEVENLABS_AGENT_ID is required for outbound calls");
  }
  if (!agentPhoneId) {
    throw new Error(
      "ELEVENLABS_AGENT_PHONE_NUMBER_ID is required for outbound calls",
    );
  }

  const dynamic: Record<string, string> = {
    ...emptyAgentVariables(),
    outbound_kind: params.kind,
    ...params.variables,
    ...practiceDateVariables(),
    ...outboundDynamicHints(params.kind, params.variables),
  };

  const res = await elevenlabsFetch<{
    success: boolean;
    message?: string;
    conversation_id?: string | null;
    callSid?: string | null;
  }>("/v1/convai/twilio/outbound-call", {
    method: "POST",
    body: JSON.stringify({
      agent_id: agentId,
      agent_phone_number_id: agentPhoneId,
      to_number: params.toNumber,
      conversation_initiation_client_data: {
        dynamic_variables: dynamic,
      },
    }),
  });

  if (!res.success) {
    throw new Error(res.message || "ElevenLabs did not accept the outbound call");
  }
  return { call_id: res.conversation_id ?? res.callSid ?? "" };
}

/**
 * Short-lived signed WebSocket URL for the browser SDK (private agents).
 * @see https://elevenlabs.io/docs/agents-platform/api-reference/conversations/get-signed-url
 */
export async function getSignedUrl(agentId: string): Promise<string> {
  const res = await elevenlabsFetch<{ signed_url: string }>(
    `/v1/convai/conversation/get_signed_url?agent_id=${encodeURIComponent(agentId)}`,
    { method: "GET" },
  );
  return res.signed_url;
}
