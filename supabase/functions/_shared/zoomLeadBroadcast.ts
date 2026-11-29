// zoomLeadBroadcast.ts
//
// One rule, shared by broadcast-enqueue and dispatch-scheduled-templates, for
// "may a broadcast that the operator marked include_zoom_leads reach this
// conversation even though it is tagged zoom_scheduled?".
//
// Only broadcasts opt in (broadcasts.include_zoom_leads, default false). Every
// other send — first-touch, CRM warming, re-engagement, a broadcast without the
// flag — keeps treating zoom_scheduled as a blocking tag, exactly as before.
//
// Pure — no Supabase imports — so it runs under the Deno test runner.

export const ZOOM_TAG = "zoom_scheduled";

export interface ZoomLeadState {
  /** conversations.status */
  status: string | null;
  /** conversations.current_tag */
  tag: string | null;
  /** conversations.zoom_scheduled_at — the meeting's start time. */
  zoomScheduledAt: string | null;
}

/**
 * True when the conversation is blocked ONLY by its zoom booking and that
 * booking is already behind us:
 *   - tag is zoom_scheduled (any other tag — opted_out, underage,
 *     requires_human — is never reachable here);
 *   - status is active, or paused (a Mooz booking pauses the conversation);
 *     completed / anything else stays blocked;
 *   - the meeting is not in the future. A lead with an upcoming Zoom must not
 *     get a "come talk to us" broadcast. An unknown meeting time counts as
 *     upcoming (fail closed).
 */
export function isReachableZoomLead(state: ZoomLeadState, now: Date = new Date()): boolean {
  if (state.tag !== ZOOM_TAG) return false;
  if (state.status !== "active" && state.status !== "paused") return false;
  if (!state.zoomScheduledAt) return false;
  const at = new Date(state.zoomScheduledAt).getTime();
  if (Number.isNaN(at)) return false;
  return at <= now.getTime();
}

/**
 * After a zoom-inclusive broadcast reached a paused zoom lead, the
 * conversation must be active again or the bot (and the template's quick-reply
 * buttons) will ignore the lead's answer.
 */
export function needsReactivationAfterSend(state: Pick<ZoomLeadState, "status" | "tag">): boolean {
  return state.tag === ZOOM_TAG && state.status === "paused";
}
