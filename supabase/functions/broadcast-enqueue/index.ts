import { corsHeaders } from "../_shared/cors.ts";
import { HttpError, jsonResponse, requireAdmin } from "../_shared/auth.ts";
import { toCanonicalPhone } from "../_shared/normalizePhone.ts";
import { fetchOptedOutSet } from "../_shared/optedOutLookup.ts";
import { buildRecipientSet, type RawRecipient } from "../_shared/broadcastRecipients.ts";
import { isReachableZoomLead, ZOOM_TAG } from "../_shared/zoomLeadBroadcast.ts";

const BLOCKING_TAGS = new Set(["zoom_scheduled", "opted_out", "requires_human", "underage"]);
const INSERT_CHUNK = 500;
/** PostgREST caps every response at max_rows (1000 on this project). The
 *  include_existing read used to be one unpaged query, so "all leads" silently
 *  meant "the first 1000" — the 2026-08-20 broadcast reached 1000 of 3019. */
const PAGE_SIZE = 1000;
/** Fireberry statuscode 2 = נרשם (already a student). Reported, not filtered:
 *  the operator can exclude them with the status filter. */
const FB_STATUS_REGISTERED = 2;

interface EnqueueBody {
  agent_id?: string;
  template_name?: string;
  template_language?: string;
  template_variables?: string[];
  title?: string;
  scheduled_for?: string | null;
  /** When true, include ALL active leads of this agent (=product) as recipients. */
  include_existing?: boolean;
  /** Optional registration window for include_existing, on conversations.created_at.
   *  ISO timestamps; from is inclusive, before is exclusive. CSV rows are not filtered. */
  registered_from?: string | null;
  registered_before?: string | null;
  /** Optional Fireberry status filters for include_existing (conversations.fb_status_*,
   *  mirrored by fireberry-status-sync). null in the list = "no status". */
  status_mains?: Array<number | null> | null;
  status_subs?: Array<number | null> | null;
  /** Compute the audience and its suppression breakdown, write nothing. The
   *  composer calls this to show "will send to N" before the operator commits. */
  dry_run?: boolean;
  existing_lead_conversation_ids?: string[];
  /** Also reach leads tagged zoom_scheduled whose meeting is already past
   *  (zoomLeadBroadcast.ts). Default false = they stay suppressed. Only this
   *  broadcast is affected; the dispatcher reads the flag off the broadcast. */
  include_zoom_leads?: boolean;
  csv_recipients?: Array<{ phone?: string; name?: string; variables?: string[] }>;
}

/** A valid ISO timestamp, null when absent; throws 400 on garbage. */
function parseOptionalIso(value: unknown, field: string): string | null {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string" || Number.isNaN(new Date(value).getTime())) {
    throw new HttpError(400, `${field} must be an ISO timestamp`);
  }
  return new Date(value).toISOString();
}

/**
 * PostgREST `or` expression for "column is one of these statuses", where a
 * null entry means "has no status". Null when there is no filter; 400 on junk.
 */
function statusFilter(column: string, values: unknown, field: string): string | null {
  if (values === undefined || values === null) return null;
  if (!Array.isArray(values)) throw new HttpError(400, `${field} must be an array`);
  if (values.length === 0) return null;
  const codes: number[] = [];
  let includeNone = false;
  for (const v of values) {
    if (v === null) includeNone = true;
    else if (typeof v === "number" && Number.isInteger(v)) codes.push(v);
    else throw new HttpError(400, `${field} entries must be integers or null`);
  }
  const parts: string[] = [];
  if (codes.length > 0) parts.push(`${column}.in.(${codes.join(",")})`);
  if (includeNone) parts.push(`${column}.is.null`);
  return parts.join(",");
}

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    if (req.method !== "POST") throw new HttpError(405, "POST only");
    const { callerId, admin } = await requireAdmin(req);

    let body: EnqueueBody;
    try {
      body = await req.json();
    } catch {
      throw new HttpError(400, "invalid JSON");
    }

    const agentId = body.agent_id;
    const templateName = (body.template_name ?? "").trim();
    const templateLanguage = (body.template_language ?? "he").trim();
    const title = (body.title ?? "").trim();
    const dryRun = body.dry_run === true;
    const includeZoom = body.include_zoom_leads === true;
    const registeredFrom = parseOptionalIso(body.registered_from, "registered_from");
    const registeredBefore = parseOptionalIso(body.registered_before, "registered_before");
    const mainFilter = statusFilter("fb_status_main", body.status_mains, "status_mains");
    const subFilter = statusFilter("fb_status_sub", body.status_subs, "status_subs");
    if (!agentId) throw new HttpError(400, "agent_id is required");
    // A dry run only sizes the audience, so it needs no template or title yet.
    if (!dryRun && (!templateName || !title)) {
      throw new HttpError(400, "agent_id, template_name and title are required");
    }
    const defaultVariables = Array.isArray(body.template_variables)
      ? body.template_variables.filter((v) => typeof v === "string")
      : [];

    const { data: agent } = await admin
      .from("agents")
      .select("id, is_paused")
      .eq("id", agentId)
      .maybeSingle();
    if (!agent) throw new HttpError(404, "agent not found");
    if (agent.is_paused && !dryRun) throw new HttpError(409, "agent is paused (kill switch on)");

    // Template + idempotency checks only matter when we are about to write.
    if (!dryRun) {
      const { data: tpl } = await admin
        .from("broadcast_templates")
        .select("id")
        .eq("agent_id", agentId)
        .eq("name", templateName)
        .eq("language", templateLanguage)
        .eq("is_active", true)
        .maybeSingle();
      if (!tpl) throw new HttpError(400, "template is not a registered active broadcast template for this agent");

      const cutoff = new Date(Date.now() - 60_000).toISOString();
      const { data: dup } = await admin
        .from("broadcasts")
        .select("id, total_recipients, suppressed_count, suppressed_breakdown")
        .eq("agent_id", agentId)
        .eq("title", title)
        .eq("created_by", callerId)
        .gte("created_at", cutoff)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (dup) {
        return jsonResponse(
          { broadcast_id: dup.id, total_recipients: dup.total_recipients, suppressed_count: dup.suppressed_count, suppressed_breakdown: dup.suppressed_breakdown, idempotent: true },
          { headers: corsHeaders },
        );
      }
    }

    const raw: RawRecipient[] = [];
    const convIds = (body.existing_lead_conversation_ids ?? []).filter((s) => typeof s === "string");
    if (convIds.length > 0) {
      const { data: convs } = await admin
        .from("conversations")
        .select("id, lead_phone, lead_name")
        .eq("agent_id", agentId)
        .in("id", convIds);
      for (const c of convs ?? []) {
        raw.push({ phone: c.lead_phone as string, name: (c as { lead_name?: string }).lead_name ?? null, conversationId: c.id as string });
      }
    }
    if (body.include_existing === true) {
      for (let from = 0; ; from += PAGE_SIZE) {
        let query = admin
          .from("conversations")
          .select("id, lead_phone, lead_name")
          .eq("agent_id", agentId);
        // A Mooz booking pauses the conversation, so zoom leads are mostly
        // status='paused'. With the flag, let exactly those rows in; the
        // per-phone check below still drops anyone whose zoom is upcoming.
        query = includeZoom
          ? query.or(`status.eq.active,and(status.eq.paused,current_tag.eq.${ZOOM_TAG})`)
          : query.eq("status", "active");
        if (registeredFrom) query = query.gte("created_at", registeredFrom);
        if (registeredBefore) query = query.lt("created_at", registeredBefore);
        // Two `or` groups are ANDed: (main in …) AND (sub in …).
        if (mainFilter) query = query.or(mainFilter);
        if (subFilter) query = query.or(subFilter);
        // Stable order, or pages can overlap/skip while rows change underneath.
        const { data: convs, error: convErr } = await query.order("id").range(from, from + PAGE_SIZE - 1);
        if (convErr) throw new HttpError(500, `failed to load leads: ${convErr.message}`);
        for (const c of convs ?? []) {
          raw.push({ phone: c.lead_phone as string, name: (c as { lead_name?: string }).lead_name ?? null, conversationId: c.id as string });
        }
        if (!convs || convs.length < PAGE_SIZE) break;
      }
    }
    for (const r of body.csv_recipients ?? []) {
      if (r && typeof r.phone === "string") {
        raw.push({ phone: r.phone, name: r.name ?? null, variables: Array.isArray(r.variables) ? r.variables : null });
      }
    }
    if (raw.length === 0) {
      if (dryRun) {
        return jsonResponse(
          { dry_run: true, total_recipients: 0, suppressed_count: 0, suppressed_breakdown: {} },
          { headers: corsHeaders },
        );
      }
      throw new HttpError(400, "no recipients supplied");
    }

    const candidatePhones = [
      ...new Set(raw.map((r) => toCanonicalPhone(r.phone)).filter((p): p is string => !!p)),
    ];

    // Critical gate: suppress anyone in opt_outs, tolerant of stored phone
    // format. A thrown query here must NOT be swallowed — if we can't confirm
    // opt-out state we must fail the whole broadcast rather than risk messaging
    // someone who asked to be removed.
    const optedOutPhones = await fetchOptedOutSet(admin, candidatePhones);

    const convByPhone = new Map<string, string>();
    const blockedPhones = new Set<string>();
    /** Zoom leads let through by include_zoom_leads, and which of them are
     *  already registered students — both only reported to the operator. */
    const zoomPhones = new Set<string>();
    const zoomRegisteredPhones = new Set<string>();
    const now = new Date();
    for (const group of chunk(candidatePhones, INSERT_CHUNK)) {
      const { data: convs, error: convsErr } = await admin
        .from("conversations")
        .select("id, lead_phone, status, current_tag, zoom_scheduled_at, fb_status_main")
        .eq("agent_id", agentId)
        .in("lead_phone", group);
      // Fail the broadcast rather than send to people we could not check.
      if (convsErr) throw new HttpError(500, `failed to check lead tags: ${convsErr.message}`);
      for (const c of convs ?? []) {
        const canon = toCanonicalPhone(c.lead_phone as string);
        if (!canon) continue;
        convByPhone.set(canon, c.id as string);
        const status = (c as { status?: string | null }).status ?? null;
        const tag = (c as { current_tag?: string | null }).current_tag ?? null;
        const zoomScheduledAt = (c as { zoom_scheduled_at?: string | null }).zoom_scheduled_at ?? null;
        if (includeZoom && isReachableZoomLead({ status, tag, zoomScheduledAt }, now)) {
          zoomPhones.add(canon);
          if ((c as { fb_status_main?: number | null }).fb_status_main === FB_STATUS_REGISTERED) {
            zoomRegisteredPhones.add(canon);
          }
          continue;
        }
        if ((status !== null && status !== "active") || (tag !== null && BLOCKING_TAGS.has(tag))) {
          blockedPhones.add(canon);
        }
      }
    }

    const set = buildRecipientSet({ recipients: raw, optedOutPhones, blockedPhones });
    const zoomIncluded = set.toSend.filter((r) => zoomPhones.has(r.phone)).length;
    const zoomRegistered = set.toSend.filter((r) => zoomRegisteredPhones.has(r.phone)).length;

    if (dryRun) {
      return jsonResponse(
        {
          dry_run: true,
          total_recipients: set.toSend.length,
          suppressed_count: set.suppressedCount,
          suppressed_breakdown: set.breakdown,
          zoom_included: zoomIncluded,
          zoom_registered: zoomRegistered,
        },
        { headers: corsHeaders },
      );
    }

    const scheduledFor = body.scheduled_for ?? null;
    const { data: broadcast, error: bErr } = await admin
      .from("broadcasts")
      .insert({
        agent_id: agentId,
        template_name: templateName,
        template_language: templateLanguage,
        template_variables: defaultVariables,
        title,
        status: "queued",
        scheduled_for: scheduledFor,
        total_recipients: set.toSend.length,
        suppressed_count: set.suppressedCount,
        suppressed_breakdown: set.breakdown,
        include_zoom_leads: includeZoom,
        created_by: callerId,
      })
      .select("id")
      .single();
    if (bErr || !broadcast) throw new HttpError(500, `failed to create broadcast: ${bErr?.message}`);

    const netNew = set.toSend.filter((r) => !convByPhone.has(r.phone));
    for (const group of chunk(netNew, INSERT_CHUNK)) {
      const payload = group.map((r) => ({ agent_id: agentId, lead_phone: r.phone, lead_name: r.name, status: "active" }));
      const { data: upserted } = await admin
        .from("conversations")
        .upsert(payload, { onConflict: "agent_id,lead_phone", ignoreDuplicates: false })
        .select("id, lead_phone");
      for (const c of upserted ?? []) {
        const canon = toCanonicalPhone(c.lead_phone as string);
        if (canon) convByPhone.set(canon, c.id as string);
      }
    }

    const nowIso = new Date().toISOString();
    const rows = set.toSend.map((r) => ({
      agent_id: agentId,
      conversation_id: convByPhone.get(r.phone) ?? null,
      lead_phone: r.phone,
      lead_name: r.name,
      template_name: templateName,
      template_language: templateLanguage,
      template_variables: r.variables ?? defaultVariables,
      scheduled_for: scheduledFor ?? nowIso,
      status: "pending",
      broadcast_id: broadcast.id,
    }));
    for (const group of chunk(rows, INSERT_CHUNK)) {
      const { error: insErr } = await admin.from("scheduled_messages").insert(group);
      if (insErr) {
        // No cross-statement transaction here, so a mid-way failure would leave
        // a `broadcasts` row whose total_recipients never got enqueued — and the
        // 60s idempotency guard would then hand that phantom count back on retry.
        // Roll it back manually: drop the enqueued rows, then the broadcast.
        await admin.from("scheduled_messages").delete().eq("broadcast_id", broadcast.id);
        await admin.from("broadcasts").delete().eq("id", broadcast.id);
        throw new HttpError(500, `failed to enqueue rows: ${insErr.message}`);
      }
    }

    return jsonResponse(
      {
        broadcast_id: broadcast.id,
        total_recipients: set.toSend.length,
        suppressed_count: set.suppressedCount,
        suppressed_breakdown: set.breakdown,
        zoom_included: zoomIncluded,
        zoom_registered: zoomRegistered,
      },
      { headers: corsHeaders },
    );
  } catch (err) {
    if (err instanceof HttpError) {
      return jsonResponse({ error: err.message }, { status: err.status, headers: corsHeaders });
    }
    return jsonResponse({ error: "internal error" }, { status: 500, headers: corsHeaders });
  }
});
