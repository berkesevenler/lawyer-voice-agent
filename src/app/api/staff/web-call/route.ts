import { getSignedUrl } from "@/lib/elevenlabs";
import { env } from "@/lib/env";
import { practiceDateVariables } from "@/lib/practice-datetime";
import {
  emptyAgentVariables,
  firstMessageForScenario,
  outboundDynamicHints,
} from "@/lib/call-overrides";
import {
  buildTestCallScenario,
  type TestCallScenarioId,
} from "@/lib/test-call-scenarios";
import { NextRequest, NextResponse } from "next/server";

/**
 * Returns a signed WebSocket URL + dynamic variables for the browser SDK
 * (@elevenlabs/client) so staff can test the agent from the dashboard.
 * @see https://elevenlabs.io/docs/agents-platform/api-reference/conversations/get-signed-url
 */
export async function POST(req: NextRequest) {
  const agentId = env.ELEVENLABS_AGENT_ID();
  if (!agentId) {
    return NextResponse.json(
      { error: "ELEVENLABS_AGENT_ID is not set. Add it in Vercel / .env.local." },
      { status: 503 },
    );
  }

  let scenarioId: TestCallScenarioId = "inbound";
  try {
    const body = (await req.json()) as { scenario?: string };
    if (body.scenario?.trim() === "inbound") {
      scenarioId = "inbound";
    }
  } catch {
    /* empty body = inbound */
  }

  const dates = practiceDateVariables();
  const scenario = buildTestCallScenario(scenarioId, dates.practice_date_iso);
  const outboundHints = scenario.outboundKind
    ? outboundDynamicHints(scenario.outboundKind, scenario.webVariables)
    : {};

  try {
    const signed_url = await getSignedUrl(agentId);
    return NextResponse.json({
      signed_url,
      agent_first_message: firstMessageForScenario(scenario),
      agent_language: "de",
      voice_id: env.ELEVENLABS_VOICE_ID() || undefined,
      dynamic_variables: {
        ...emptyAgentVariables(),
        staff_name: "demo",
        language: "de",
        language_instruction: "Sprich ausschließlich Deutsch. Keine englischen Fallback-Sätze.",
        ...dates,
        ...scenario.webVariables,
        ...outboundHints,
        agent_first_message: firstMessageForScenario(scenario),
      },
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to create web call";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
