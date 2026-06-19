import type { NextRequest } from "next/server";

/**
 * ElevenLabs server tools POST the tool parameters as a flat JSON object.
 * We stay tolerant of a `{ ..., parameters }` / `{ ..., args }` wrapper in case
 * a tool is configured to nest its body, and always return the argument fields
 * at the top level for our route handlers.
 */
export function normalizeToolArgs(
  body: Record<string, unknown>,
): Record<string, unknown> {
  const wrapped = body.parameters ?? body.args;
  if (
    typeof wrapped === "object" &&
    wrapped !== null &&
    !Array.isArray(wrapped)
  ) {
    return wrapped as Record<string, unknown>;
  }
  return body;
}

export async function readToolJson(
  req: NextRequest,
): Promise<Record<string, unknown>> {
  const body = (await req.json()) as Record<string, unknown>;
  return normalizeToolArgs(body);
}
