"use server";

import { deleteRow, objectToRow, readTab, rowsToObjects, updateRow } from "@/lib/sheets";
import type { CallbackStatus } from "@/lib/sheet-layout";
import { revalidatePath } from "next/cache";

async function requireUser() {
  /* Demo: no auth */
}

export async function updateCallbackStatus(
  callId: string,
  status: CallbackStatus,
): Promise<{ success?: boolean; error?: string }> {
  try {
    await requireUser();
    const raw = await readTab("calls");
    const rows = rowsToObjects("calls", raw);
    const idx = rows.findIndex((r) => r.call_id === callId);
    if (idx < 0) return { error: "Anruf nicht gefunden" };

    const updated = { ...rows[idx], callback_status: status };
    await updateRow("calls", idx + 2, objectToRow("calls", updated));
    revalidatePath("/uebersicht");
    revalidatePath("/anrufprotokolle");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Speichern fehlgeschlagen" };
  }
}

export async function deleteCallLog(
  callId: string,
): Promise<{ success?: boolean; error?: string }> {
  try {
    await requireUser();
    const raw = await readTab("calls");
    const rows = rowsToObjects("calls", raw);
    const idx = rows.findIndex((r) => r.call_id === callId);
    if (idx < 0) return { error: "Anruf nicht gefunden" };

    await deleteRow("calls", idx + 2);
    revalidatePath("/uebersicht");
    revalidatePath("/anrufprotokolle");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Löschen fehlgeschlagen" };
  }
}
