import { toolUnauthorized, verifyToolRequest } from "@/lib/api-guards";
import { inboundDynamicVariables } from "@/lib/call-overrides";
import { practiceDateVariables } from "@/lib/practice-datetime";
import { NextRequest, NextResponse } from "next/server";

/**
 * Conversation-initiation (personalization) webhook for inbound Twilio calls.
 *
 * ElevenLabs POSTs `{ caller_id, agent_id, called_number, call_sid }` while the
 * call connects; we reply with the dynamic variables the agent needs (the real
 * "today" in Berlin, the inbound greeting, etc.). Secure it with the same Bearer
 * secret as the server tools (set an Authorization header on the webhook).
 * @see https://elevenlabs.io/docs/eleven-agents/customization/personalization/twilio-personalization
 */
export async function POST(req: NextRequest) {
  if (!verifyToolRequest(req)) return toolUnauthorized();

  let callerId = "";
  try {
    const body = (await req.json()) as { caller_id?: string };
    callerId = body.caller_id ?? "";
  } catch {
    /* empty / non-JSON body → use blank caller id */
  }

  return NextResponse.json({
    type: "conversation_initiation_client_data",
    dynamic_variables: {
      ...practiceDateVariables(),
      ...inboundDynamicVariables(callerId),
    },
  });
}
