function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Missing environment variable: ${name}`);
  return value;
}

export const env = {
  GOOGLE_SERVICE_ACCOUNT_EMAIL: () =>
    required("GOOGLE_SERVICE_ACCOUNT_EMAIL", process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL),
  GOOGLE_PRIVATE_KEY: () => {
    let raw = required("GOOGLE_PRIVATE_KEY", process.env.GOOGLE_PRIVATE_KEY).trim();
    if ((raw.startsWith('"') && raw.endsWith('"')) || (raw.startsWith("'") && raw.endsWith("'"))) {
      raw = raw.slice(1, -1);
    }
    return raw.replace(/\\n/g, "\n");
  },
  GOOGLE_SHEET_ID: () => required("GOOGLE_SHEET_ID", process.env.GOOGLE_SHEET_ID),

  /** Single key for the whole ElevenLabs Conversational AI pipeline (STT + LLM + TTS). */
  ELEVENLABS_API_KEY: () => process.env.ELEVENLABS_API_KEY ?? "",
  ELEVENLABS_AGENT_ID: () => (process.env.ELEVENLABS_AGENT_ID ?? "").trim(),
  /** Optional German voice override for browser tests / sessions. */
  ELEVENLABS_VOICE_ID: () => (process.env.ELEVENLABS_VOICE_ID ?? "").trim(),
  /** ElevenLabs ID of the imported Twilio number (required for outbound phone calls). */
  ELEVENLABS_AGENT_PHONE_NUMBER_ID: () =>
    (process.env.ELEVENLABS_AGENT_PHONE_NUMBER_ID ?? "").trim(),
  /** Bearer secret checked on server-tool + personalization webhooks (set as a header in ElevenLabs). */
  ELEVENLABS_TOOL_SECRET: () => (process.env.ELEVENLABS_TOOL_SECRET ?? "").trim(),
  /** HMAC secret used to verify post-call webhook signatures (ElevenLabs-Signature header). */
  ELEVENLABS_WEBHOOK_SECRET: () => (process.env.ELEVENLABS_WEBHOOK_SECRET ?? "").trim(),

  CRON_SECRET: () => process.env.CRON_SECRET ?? "",

  /** Optional; Auth.js reads AUTH_SECRET / NEXTAUTH_SECRET directly in `src/auth.ts`. */
  AUTH_SECRET: () => process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET ?? "",
  AUTH_URL: () => process.env.AUTH_URL ?? process.env.NEXTAUTH_URL ?? "http://localhost:3000",
};
