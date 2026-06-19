"use client";

import { AgentTestPanel } from "./agent-test-panel";
import type { TestCallScenarioId } from "@/lib/test-call-scenarios";

export function TestCallShell() {
  const scenarioId: TestCallScenarioId = "inbound";

  return (
    <div className="mx-auto max-w-lg space-y-8">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-gray-900">Agent testen</h1>
        <p className="mt-1 text-sm text-gray-500">
          Browser-Test per Mikrofon. Der Agent nimmt das Anliegen auf und speichert das Gespräch danach in den Anrufprotokollen.
        </p>
      </div>

      <div className="border-t border-gray-100 pt-6">
        <AgentTestPanel scenarioId={scenarioId} />
      </div>
    </div>
  );
}
