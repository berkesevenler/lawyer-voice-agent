export type TestCallScenarioId = "inbound";

export type TestCallScenario = {
  id: TestCallScenarioId;
  title: string;
  description: string;
  webVariables: Record<string, string>;
  outboundKind?: "reminder" | "followup" | "recall";
};

export function buildTestCallScenario(
  id: TestCallScenarioId,
  _practiceDateIso: string,
): TestCallScenario {
  switch (id) {
    case "inbound":
      return {
        id,
        title: "Mandant ruft an",
        description:
          "Eingehender Anruf im Browser: Anliegen aufnehmen, Kontaktdaten erfassen und Rückruf durch die Kanzlei ankündigen. Kein echter Telefonanruf.",
        webVariables: {
          channel: "web_demo_inbound",
          outbound_kind: "",
          patient_name: "",
          client_name: "",
          call_direction: "inbound",
          test_scenario: id,
        },
      };
  }
}

export const TEST_CALL_SCENARIO_IDS: TestCallScenarioId[] = ["inbound"];
