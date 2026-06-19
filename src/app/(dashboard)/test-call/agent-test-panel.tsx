"use client";

import type { Conversation } from "@elevenlabs/client";
import type { TestCallScenarioId } from "@/lib/test-call-scenarios";
import { useCallback, useEffect, useRef, useState } from "react";

type TranscriptLine = { role: "agent" | "user" | "other"; content: string };
type Phase = "idle" | "connecting" | "live" | "saving" | "ended";

const phaseLabel: Record<Phase, string> = {
  idle: "Bereit",
  connecting: "Verbindung wird aufgebaut …",
  live: "Gespräch läuft",
  saving: "Speichere Anrufprotokoll …",
  ended: "Beendet",
};

function createClientCallId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `web-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function microphoneHelpMessage(): string {
  const host = typeof window !== "undefined" ? window.location.host : "dieser Seite";
  const protocol = typeof window !== "undefined" ? window.location.protocol : "";
  const isLocalhost = host.startsWith("localhost") || host.startsWith("127.0.0.1");

  if (protocol === "http:" && !isLocalhost) {
    return `Mikrofonzugriff wurde blockiert. Browser erlauben Mikrofone meist nur auf HTTPS oder localhost. Öffnen Sie die App lokal über http://localhost:3000/test-call oder verwenden Sie eine HTTPS-URL. Aktuelle URL: ${host}.`;
  }

  return `Mikrofonzugriff wurde blockiert. Bitte in der Browser-Adressleiste das Mikrofon für ${host} erlauben und dann erneut auf „Test Agent“ klicken.`;
}

function TranscriptBubble({ line }: { line: TranscriptLine }) {
  const isAgent = line.role === "agent";
  const isUser = line.role === "user";
  return (
    <div
      className={
        isAgent
          ? "max-w-[min(100%,28rem)] self-start rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm leading-relaxed text-gray-800"
          : isUser
            ? "max-w-[min(100%,28rem)] self-end rounded-lg bg-gray-900 px-3 py-2 text-sm leading-relaxed text-white"
            : "max-w-full self-center rounded px-2 py-1 text-xs text-gray-400"
      }
    >
      {isAgent ? (
        <span className="mb-0.5 block text-[10px] font-medium uppercase tracking-wide text-gray-400">
          Agent
        </span>
      ) : null}
      {isUser ? (
        <span className="mb-0.5 block text-[10px] font-medium uppercase tracking-wide text-gray-400">
          Sie
        </span>
      ) : null}
      {line.content}
    </div>
  );
}

function isTranscriptNoise(content: string): boolean {
  const normalized = content
    .trim()
    .toLowerCase()
    .replace(/[.!?]+$/g, "");
  return (
    normalized === "..." ||
    normalized === "…" ||
    normalized === "[silence]" ||
    normalized === "anruf beendet" ||
    normalized === "call ended"
  );
}

export function AgentTestPanel(props: {
  scenarioId: TestCallScenarioId;
}) {
  const { scenarioId } = props;
  const convRef = useRef<Conversation | null>(null);
  const linesRef = useRef<TranscriptLine[]>([]);
  const callIdRef = useRef<string>("");
  const startedAtRef = useRef<number>(0);
  const savedRef = useRef(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [lines, setLines] = useState<TranscriptLine[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const teardownClient = useCallback(() => {
    const conv = convRef.current;
    convRef.current = null;
    if (!conv) return;
    void conv.endSession().catch(() => {
      /* ignore */
    });
  }, []);

  useEffect(() => {
    linesRef.current = [];
    teardownClient();
    const resetTimer = window.setTimeout(() => {
      setPhase("idle");
      setLines([]);
      setError(null);
      setSavedMessage(null);
    }, 0);
    return () => window.clearTimeout(resetTimer);
  }, [scenarioId, teardownClient]);

  useEffect(() => () => teardownClient(), [teardownClient]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [lines]);

  const saveCallLog = useCallback(async () => {
    if (savedRef.current) return;
    const transcript = linesRef.current.filter((line) => line.content.trim() && !isTranscriptNoise(line.content));
    if (transcript.length === 0) return;

    savedRef.current = true;
    setPhase("saving");

    const res = await fetch("/api/staff/test-call-log", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        call_id: callIdRef.current,
        started_at: new Date(startedAtRef.current || Date.now()).toISOString(),
        duration_ms: startedAtRef.current ? Date.now() - startedAtRef.current : 0,
        transcript,
      }),
    });

    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      throw new Error(data.error || "Anrufprotokoll konnte nicht gespeichert werden");
    }
    setSavedMessage("Anruf wurde in Anrufprotokolle gespeichert.");
  }, []);

  const startCall = useCallback(async () => {
    setError(null);
    setSavedMessage(null);
    setLines([]);
    linesRef.current = [];
    callIdRef.current = createClientCallId();
    startedAtRef.current = Date.now();
    savedRef.current = false;
    setPhase("connecting");

    try {
      const res = await fetch("/api/staff/web-call", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenario: scenarioId }),
      });
      const data = (await res.json()) as {
        signed_url?: string;
        dynamic_variables?: Record<string, string>;
        agent_first_message?: string;
        agent_language?: "de";
        voice_id?: string;
        error?: string;
      };
      if (!res.ok) {
        setPhase("idle");
        setError(data.error ?? `Anfrage fehlgeschlagen (${res.status})`);
        return;
      }
      if (!data.signed_url) {
        setPhase("idle");
        setError("Keine Verbindungs-URL erhalten");
        return;
      }

      try {
        await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch {
        setPhase("idle");
        setError(microphoneHelpMessage());
        return;
      }

      const { Conversation } = await import("@elevenlabs/client");
      const conv = await Conversation.startSession({
        signedUrl: data.signed_url,
        dynamicVariables: data.dynamic_variables ?? {},
        overrides: {
          agent: {
            language: data.agent_language ?? "de",
            firstMessage:
              data.agent_first_message ??
              "Guten Tag, Sie erreichen Voice AI. Mein Name ist der digitale Assistent. Wie kann ich Ihnen helfen?",
          },
          tts: data.voice_id
            ? {
                voiceId: data.voice_id,
              }
            : undefined,
        },
        onConnect: () => {
          setPhase("live");
          setError(null);
        },
        onDisconnect: () => {
          void saveCallLog()
            .catch((e) => setError(e instanceof Error ? e.message : "Anrufprotokoll konnte nicht gespeichert werden"))
            .finally(() => setPhase("ended"));
        },
        onMessage: ({ message, role }: { message: string; role: "user" | "agent" }) => {
          const content = typeof message === "string" ? message.trim() : "";
          if (!content || isTranscriptNoise(content)) return;
          const line: TranscriptLine = { role: role === "user" ? "user" : "agent", content };
          linesRef.current = [...linesRef.current, line];
          setLines(linesRef.current);
        },
        onError: (message: string) => {
          console.error(message);
          setError(typeof message === "string" ? message : "Anruffehler");
          setPhase("idle");
        },
      });
      convRef.current = conv;
    } catch (e) {
      setPhase("idle");
      setError(e instanceof Error ? e.message : "Anruf konnte nicht gestartet werden");
    }
  }, [saveCallLog, scenarioId]);

  const endCall = useCallback(() => {
    teardownClient();
    void saveCallLog()
      .catch((e) => setError(e instanceof Error ? e.message : "Anrufprotokoll konnte nicht gespeichert werden"))
      .finally(() => setPhase("ended"));
  }, [saveCallLog, teardownClient]);

  const isLive = phase === "live";
  const isBusy = phase === "connecting" || phase === "saving";

  return (
    <div className="relative z-0 flex w-full min-w-0 flex-col">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
        <p className="text-sm font-medium text-gray-900">Voice Agent</p>
        <span className="text-xs text-gray-400">{phaseLabel[phase]}</span>
      </div>

      <div
        ref={scrollRef}
        className="flex min-h-[240px] max-h-[min(400px,50vh)] w-full flex-col gap-2 overflow-y-auto rounded-lg border border-gray-200 p-4"
      >
        {lines.length === 0 ? (
          <div className="flex flex-1 items-center justify-center">
            <p className="text-sm text-gray-400">
              {phase === "idle"
                ? "Klicken Sie auf „Test Agent“ und erlauben Sie den Mikrofonzugriff."
                : phase === "connecting"
                  ? "Bitte warten …"
                  : phase === "saving"
                    ? "Anrufprotokoll wird gespeichert …"
                  : "Keine Transkriptzeilen."}
            </p>
          </div>
        ) : (
          lines.map((line, i) => (
            <TranscriptBubble key={`${i}-${line.role}-${line.content.slice(0, 32)}`} line={line} />
          ))
        )}
      </div>

      {error ? (
        <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800" role="alert">
          {error}
        </div>
      ) : null}

      {savedMessage ? (
        <p className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {savedMessage}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap justify-end gap-2">
        {!isLive ? (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => void startCall()}
            className="rounded-lg bg-gray-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
          >
            {phase === "saving" ? "Speichert …" : isBusy ? "Verbinde …" : "Test Agent"}
          </button>
        ) : (
          <button
            type="button"
            onClick={endCall}
            className="rounded-lg border border-gray-200 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Beenden
          </button>
        )}
      </div>
    </div>
  );
}
