import type { OutboundKind } from "@/lib/elevenlabs";
import type { TestCallScenario } from "@/lib/test-call-scenarios";
import { APP } from "@/lib/kanzlei";

function formatISODateSpokenDe(iso: string): string {
  const parts = iso.trim().split("-").map((x) => parseInt(x, 10));
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return iso;
  const [y, m, d] = parts;
  const dt = new Date(y, (m ?? 1) - 1, d ?? 1);
  return new Intl.DateTimeFormat("de-DE", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(dt);
}

export function outboundGreeting(vars: Record<string, string>): string {
  const name = vars.patient_name?.trim() || vars.client_name?.trim() || "";
  return name
    ? `Guten Tag, hier spricht ${APP.name}. Spreche ich mit ${name}?`
    : `Guten Tag, hier spricht ${APP.name}. Mit wem spreche ich bitte?`;
}

export function outboundReason(
  kind: OutboundKind,
  vars: Record<string, string>,
): string {
  const time = vars.appointment_time?.trim() || "";
  const timePart = time ? ` um ${time} Uhr` : "";
  const dateIso = vars.appointment_date?.trim() || "";
  const datePart = dateIso ? ` am ${formatISODateSpokenDe(dateIso)}` : "";
  const matter = vars.treatment?.trim() || vars.matter_type?.trim() || "Ihrem Beratungstermin";

  switch (kind) {
    case "reminder":
      return `Ich rufe wegen Ihres Termins${datePart}${timePart} an – ${matter}. Werden Sie den Termin wahrnehmen?`;
    case "followup":
      return `Ich melde mich kurz nach Ihrer Beratung (${matter}) und möchte fragen, ob noch Fragen offen sind.`;
    case "recall":
      return `Wir möchten uns erkundigen, ob Sie weiterhin Unterstützung benötigen. Möchten Sie einen Folgetermin vereinbaren?`;
  }
}

export const INBOUND_FIRST_MESSAGE = `Guten Tag, Kanzlei Vogel & Partner, digitale Assistenz Laura. Ich bin ein KI-Assistent. Dieses Gespräch wird zur Erstellung einer Anrufnotiz verarbeitet, gespeichert und vertraulich an die Kanzlei weitergeleitet, damit ein Anwalt oder das Sekretariat sich bei Ihnen melden kann. Sind Sie damit einverstanden?`;

const AGENT_VARIABLE_KEYS = [
  "patient_name",
  "client_name",
  "date_of_birth",
  "user_number",
  "appointment_date",
  "appointment_time",
  "treatment",
  "matter_type",
  "recall_interval_months",
  "last_visit",
  "outbound_kind",
  "call_direction",
  "outbound_opening_hint",
  "agent_first_message",
  "staff_name",
] as const;

export function emptyAgentVariables(): Record<string, string> {
  return Object.fromEntries(AGENT_VARIABLE_KEYS.map((k) => [k, ""]));
}

export function outboundDynamicHints(
  kind: OutboundKind,
  variables: Record<string, string>,
): Record<string, string> {
  return {
    agent_first_message: outboundGreeting(variables),
    outbound_opening_hint: outboundReason(kind, variables),
    call_direction: "outbound",
  };
}

export function firstMessageForScenario(scenario: TestCallScenario): string {
  return scenario.outboundKind
    ? outboundGreeting(scenario.webVariables)
    : INBOUND_FIRST_MESSAGE;
}

export function inboundDynamicVariables(callerId: string): Record<string, string> {
  return {
    ...emptyAgentVariables(),
    call_direction: "inbound",
    outbound_kind: "",
    user_number: callerId.trim(),
    agent_first_message: INBOUND_FIRST_MESSAGE,
  };
}
