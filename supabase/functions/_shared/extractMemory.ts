// extractMemory.ts
//
// Runs AFTER the agent sends a reply. Calls Claude a second time in
// JSON mode (assistant prefill technique) and asks it to read the whole
// conversation and return a structured snapshot of what we know about
// the lead so far. The result is upserted into `lead_memory`.
//
// Also drives a simple "escalate to human" rule: if red_flags contains
// "underage" we tag the conversation 'underage'; if any other flag is
// present we tag it 'requires_human'. Terminal tags (zoom_scheduled,
// opted_out) are never overwritten.
//
// Never throws — the lead has already received their reply, this is
// pure analytics. Any failure is recorded via logError.

import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";
import Anthropic from "https://esm.sh/@anthropic-ai/sdk@0.88.0";
import { logError } from "./logError.ts";
import { enqueueFailedMessage } from "./dlq.ts";
import {
  buildHandoffPayload,
  fireHandoffWebhook,
  type HandoffConversation,
  type HandoffLeadMemory,
} from "./fireHandoffWebhook.ts";
import type { Langfuse } from "./langfuse.ts";
import { splitRedFlags } from "./redFlagSeverity.ts";
import { buildConversationViewUrlSafe } from "./embedLink.ts";


// Format an ISO timestamp into Asia/Jerusalem date / time / datetime
// strings. Independent of the host timezone — uses Intl with the
// timeZone option so it works the same in Supabase Edge (UTC) and
// any other runtime. Returns three matched formats so Make.com can
// pick whichever fits the target CRM column.
function formatJerusalemTime(iso: string): {
  date: string;
  time: string;
  datetime: string;
} {
  const d = new Date(iso);
  // YYYY-MM-DD — sortable; works as a Fireberry Date field.
  const date = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jerusalem",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
  // HH:mm 24-hour.
  const time = new Intl.DateTimeFormat("he-IL", {
    timeZone: "Asia/Jerusalem",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d);
  // Hebrew-style "DD/MM/YYYY HH:mm" — drop into a single CRM note.
  const dt = new Intl.DateTimeFormat("he-IL", {
    timeZone: "Asia/Jerusalem",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d);
  // Intl in "he-IL" returns "DD.MM.YYYY, HH:mm" — normalise the
  // separators so Make.com sees a predictable "DD/MM/YYYY HH:mm".
  const datetime = dt.replace(/\./g, "/").replace(",", "").replace(/\s+/g, " ").trim();
  return { date, time, datetime };
}

export const MEMORY_EXTRACTOR_MODEL = "claude-haiku-4-5";
export const MEMORY_EXTRACTOR_PROMPT_TYPE = "memory_extractor";

const TERMINAL_TAGS: ReadonlySet<string> = new Set([
  "zoom_scheduled",
  "opted_out",
  "ghosted",
]);

const PRIMARY_OBJECTION_VALUES: ReadonlySet<string> = new Set([
  "action",
  "trust",
  "belonging",
  "timing",
  "money",
  "analytical",
  "negative",
  "unknown",
]);

export interface ExtractedMemory {
  q1_age: number | null;
  q2_motivation: string | null;
  q3_dream_change: string | null;
  q4_blocker: string | null;
  q5_urgency: string | null;
  q6_investment: string | null;
  /** Email captured during the warmup flow. Downstream consumers (Mooz
   *  booking, Fireberry CRM) require it; if the lead refuses, the value
   *  stays null and Make.com falls back to phone-only lookup. */
  q7_email: string | null;
  /** True iff the conversation contains an explicit "yes I want a meeting"
   *  from the lead — accepting a proposed time, saying "כן בוא נקבע" /
   *  "מתי?" / similar. Once true is observed for a conversation we lock
   *  in a timestamp (`lead_memory.meeting_consented_at`); the bool can
   *  flicker turn-to-turn but the timestamp never clears. */
  meeting_consented: boolean;
  conversation_summary: string | null;
  primary_objection: string | null;
  red_flags: string[];
  notes_for_advisor: string | null;
}

/**
 * Coerce an arbitrary parsed JSON value into the ExtractedMemory shape.
 * Unknown / bad-typed fields collapse to null; this never throws.
 * Returns null only if the input is not an object at all.
 */
export function coerceExtractedMemory(parsed: unknown): ExtractedMemory | null {
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
  const o = parsed as Record<string, unknown>;

  function asTrimmedString(v: unknown): string | null {
    if (typeof v !== "string") return null;
    const t = v.trim();
    return t.length === 0 ? null : t;
  }
  function asPositiveInt(v: unknown): number | null {
    if (typeof v === "number" && Number.isFinite(v) && v > 0 && v < 130) {
      return Math.floor(v);
    }
    if (typeof v === "string") {
      const n = parseInt(v, 10);
      if (Number.isFinite(n) && n > 0 && n < 130) return n;
    }
    return null;
  }
  function asObjection(v: unknown): string | null {
    if (typeof v !== "string") return null;
    return PRIMARY_OBJECTION_VALUES.has(v) ? v : null;
  }
  // Light email validation: presence of @ + a dot in the domain side.
  // We don't run RFC-5322 here — Claude only sees user-provided text and
  // we'd rather pass through a slightly off email than drop it; the
  // downstream CRM does its own validation.
  function asEmail(v: unknown): string | null {
    if (typeof v !== "string") return null;
    const t = v.trim().toLowerCase();
    if (t.length === 0 || t.length > 254) return null;
    const at = t.indexOf("@");
    if (at <= 0 || at === t.length - 1) return null;
    const domain = t.slice(at + 1);
    if (!domain.includes(".")) return null;
    return t;
  }
  function asStringArray(v: unknown): string[] {
    if (!Array.isArray(v)) return [];
    const out: string[] = [];
    for (const item of v) {
      if (typeof item === "string") {
        const t = item.trim();
        if (t.length > 0 && out.length < 5) out.push(t);
      }
    }
    return out;
  }

  return {
    q1_age: asPositiveInt(o.q1_age),
    q2_motivation: asTrimmedString(o.q2_motivation),
    q3_dream_change: asTrimmedString(o.q3_dream_change),
    q4_blocker: asTrimmedString(o.q4_blocker),
    q5_urgency: asTrimmedString(o.q5_urgency),
    q6_investment: asTrimmedString(o.q6_investment),
    q7_email: asEmail(o.q7_email),
    meeting_consented: o.meeting_consented === true,
    conversation_summary: asTrimmedString(o.conversation_summary),
    primary_objection: asObjection(o.primary_objection),
    red_flags: asStringArray(o.red_flags),
    notes_for_advisor: asTrimmedString(o.notes_for_advisor),
  };
}

/**
 * Map extracted memory → conversation tag, given the current tag. Returns
 * the tag to write (or null to leave it alone). Terminal tags are
 * never overwritten.
 */
export function decideConversationTag(
  memory: ExtractedMemory,
  currentTag: string | null,
  /** What the lead wrote — decides whether a generic financial flag is
   *  serious enough to mute the bot (redFlagSeverity.ts). */
  leadText = "",
): string | null {
  const flags = memory.red_flags.map((f) => f.toLowerCase());
  // SAFETY OVERRIDE: underage red_flag wins over EVERYTHING including
  // terminal tags. A lead who answered the 5 questions ("done") and got
  // zoom_scheduled can later admit being a minor — we must re-tag so
  // advisors don't reach out. Legal exposure under Israeli consumer law.
  if (flags.some((f) => f.includes("underage"))) return "underage";
  // Other terminal tags otherwise stay (zoom_scheduled / opted_out / ghosted).
  if (currentTag && TERMINAL_TAGS.has(currentTag)) return null;
  // Only sensitive flags mute the bot (redFlagSeverity.ts). The rest are
  // advisor notes: they still ride along in lead_memory and the handoff
  // payload, and still block the consent handoff and bot bookings.
  if (splitRedFlags(memory.red_flags, leadText).sensitive.length > 0) return "requires_human";
  return null;
}

export type FunnelStage = "cold" | "mid" | "done";

/** The 5 core qualification questions — the subset of ExtractedMemory that
 *  the funnel logic and the zoom-qualification gate reason about. */
export type CoreQuestionFields = Pick<
  ExtractedMemory,
  "q1_age" | "q2_motivation" | "q3_dream_change" | "q4_blocker" | "q5_urgency"
>;

/**
 * Count of the 5 core qualification questions answered. q6_investment is
 * a bonus signal — it does NOT count towards the "done" trigger, because
 * the agent's brief is to advance based on q1-q5.
 */
export function countCoreAnswered(memory: CoreQuestionFields): number {
  let n = 0;
  if (memory.q1_age !== null) n++;
  if (memory.q2_motivation !== null) n++;
  if (memory.q3_dream_change !== null) n++;
  if (memory.q4_blocker !== null) n++;
  if (memory.q5_urgency !== null) n++;
  return n;
}

function computeFunnelStage(
  memory: ExtractedMemory,
  currentTag: string | null,
): FunnelStage {
  if (currentTag && TERMINAL_TAGS.has(currentTag)) return "done";
  const answered = countCoreAnswered(memory);
  if (answered >= 5) return "done";
  if (answered >= 1) return "mid";
  return "cold";
}

/**
 * Map extracted memory + current state → funnel stage. Returns the stage
 * to write (or null to leave it alone).
 *
 * Rules:
 *   - `done` is terminal — never downgrade once reached.
 *   - Any terminal tag (zoom_scheduled / opted_out / ghosted) → `done`.
 *   - All 5 core questions answered (q1-q5) → `done` (handoff-ready).
 *   - At least 1 of q1-q5 answered → `mid` (lead is engaged).
 *   - Otherwise → `cold` (initial).
 */
export function decideFunnelStage(
  memory: ExtractedMemory,
  currentTag: string | null,
  currentStage: string | null,
): FunnelStage | null {
  if (currentStage === "done") return null;
  const desired = computeFunnelStage(memory, currentTag);
  return desired === currentStage ? null : desired;
}

// Tags that say "this lead is no longer in the auto-reply funnel" — either
// already handed off, opted out, escalated to human, or under 18.
const NON_HANDOFF_TAGS: ReadonlySet<string> = new Set([
  "zoom_scheduled",
  "opted_out",
  "ghosted",
  "underage",
  "requires_human",
]);

/**
 * True iff this turn is the moment to escalate the lead to an advisor.
 *
 * Old rule (pre-2026-05-19): "all 5 core questions answered + no red flags
 * + not in a blocking tag" was enough. That blew up on the Hodaya case —
 * the extractor inferred answers from passing conversational signals, the
 * funnel flipped to done, and a lead who never agreed to a meeting got
 * shipped to Mooz (which then 400'd on the missing email).
 *
 * New rule: ALL of these must hold.
 *   - nextStage === "done" (q1-q5 collected — gating signal)
 *   - currentStage !== "done" (do not re-fire)
 *   - memory.red_flags is empty (vulnerable / underage / hostile leads
 *     never auto-route to a sales call)
 *   - currentTag is not in NON_HANDOFF_TAGS (already handed off / opted
 *     out / escalated)
 *   - meetingConsentedAt is non-null (the lead actually said yes)
 *   - memory.q7_email is non-null (Mooz needs it; phone-only fallback is
 *     not implemented in the Make scenario today)
 *
 * Caller decides what to do with `true` — assign an advisor, pause the
 * conversation, set `current_tag = zoom_scheduled`. Kept pure so the
 * decision is unit-testable without DB stubs.
 */
export function shouldTriggerZoomHandoff(
  memory: ExtractedMemory,
  currentTag: string | null,
  currentStage: string | null,
  nextStage: FunnelStage | null,
  meetingConsentedAt: string | null,
): boolean {
  if (nextStage !== "done") return false;
  if (currentStage === "done") return false;
  if (memory.red_flags.length > 0) return false;
  if (currentTag && NON_HANDOFF_TAGS.has(currentTag)) return false;
  if (!meetingConsentedAt) return false;
  if (!memory.q7_email) return false;
  return true;
}

interface AnthropicContentBlock {
  type: string;
  text?: unknown;
  name?: unknown;
  input?: unknown;
}

/**
 * Render the conversation as a labelled transcript inside ONE user message.
 *
 * Why this exists — the bug it fixes (2026-07-29):
 * The extractor used to receive `claudeMessages` verbatim, i.e. the same
 * alternating user/assistant array the agent itself uses, plus a bare `{`
 * assistant prefill. That structure told Haiku "you are the bot in this
 * WhatsApp chat, continue your turn", while the system prompt said "you
 * are an analyst, emit JSON". Structure won: the model completed the `{`
 * as an invented control directive — `{wait_for_response}`,
 * `{template:series_marketing_1}`, `{end_conversation}` — 6–29 characters
 * of pseudo-syntax that failed JSON.parse on ~95% of calls for a month.
 *
 * Flattening the chat into a transcript the model *reads* removes the
 * conversational role-play entirely: there is no assistant turn to
 * continue, so the model can only describe what it sees.
 */
export function renderTranscript(
  messages: ReadonlyArray<{ role: "user" | "assistant"; content: string }>,
): string {
  return messages
    .map((m) => `${m.role === "user" ? "Lead" : "Agent"}: ${m.content.trim()}`)
    .join("\n");
}

/** Field schema for the forced tool call. Mirrors `ExtractedMemory`; the
 *  model fills it in directly, so there is no JSON text to parse and no
 *  parse-failure class at all. */
export const EXTRACT_MEMORY_TOOL = {
  name: "extract_memory",
  description:
    "Record the structured facts the lead has explicitly stated in the conversation. " +
    "Use null for anything the lead has not said. Never guess or invent values.",
  input_schema: {
    type: "object",
    properties: {
      q1_age: { type: ["integer", "null"], description: "Lead's age, if stated." },
      q2_motivation: { type: ["string", "null"], description: "Why they are interested." },
      q3_dream_change: { type: ["string", "null"], description: "What they want to change." },
      q4_blocker: { type: ["string", "null"], description: "What is stopping them." },
      q5_urgency: { type: ["string", "null"], description: "How soon they want to start." },
      q6_investment: { type: ["string", "null"], description: "What they can invest (time/money) if stated." },
      q7_email: { type: ["string", "null"], description: "Email address, only if the lead gave one." },
      meeting_consented: {
        type: "boolean",
        description:
          "True ONLY if the lead explicitly agreed to a meeting (accepted a time, asked when, said let's schedule). " +
          "A friendly reply is not consent.",
      },
      conversation_summary: { type: ["string", "null"], description: "Two or three sentences." },
      primary_objection: { type: ["string", "null"], description: "Main hesitation, if any." },
      red_flags: {
        type: "array",
        items: { type: "string" },
        description: "Short codes for concerns, e.g. underage. Empty array when none.",
      },
      notes_for_advisor: { type: ["string", "null"], description: "Anything useful for the human advisor." },
    },
    required: ["meeting_consented", "red_flags"],
  },
} as const;

/** Pull the forced tool call's arguments out of the response. */
function extractToolInput(response: AnthropicMessageResponse): unknown | null {
  const block = response.content.find(
    (b) => b.type === "tool_use" && b.name === EXTRACT_MEMORY_TOOL.name,
  );
  if (!block || typeof block.input !== "object" || block.input === null) return null;
  return block.input;
}

export type ExtractorUsage = { inputTokens?: number; outputTokens?: number };

export type MemoryExtractionResult =
  | { ok: true; memory: ExtractedMemory; raw: unknown; usage: ExtractorUsage }
  | {
    ok: false;
    outcome: "claude_api_error" | "claude_no_tool_use" | "claude_unrecognised_shape";
    detail: string;
    raw?: unknown;
    usage?: ExtractorUsage;
  };

/** The exact prompt payload sent to the extractor. Exported so an offline
 *  validator can reproduce production input byte-for-byte. */
export function buildExtractorMessages(
  claudeMessages: ReadonlyArray<{ role: "user" | "assistant"; content: string }>,
): Array<{ role: "user" | "assistant"; content: string }> {
  return [
    {
      role: "user",
      content: `Here is the full WhatsApp conversation so far.\n\n` +
        `<conversation>\n${renderTranscript(claudeMessages)}\n</conversation>\n\n` +
        `Call the ${EXTRACT_MEMORY_TOOL.name} tool with everything the Lead has ` +
        `explicitly stated. Use null for anything not stated.`,
    },
  ];
}

/**
 * The extraction model call, with NO database writes and NO side effects.
 *
 * Factored out of `runMemoryExtraction` so that an offline validator can
 * exercise the exact production code path without touching `lead_memory`,
 * without changing tags, and — critically — without any chance of firing
 * the handoff webhook for a historical lead.
 */
export async function callMemoryExtractor(args: {
  anthropic: Anthropic;
  systemPrompt: string;
  claudeMessages: ReadonlyArray<{ role: "user" | "assistant"; content: string }>;
}): Promise<MemoryExtractionResult> {
  let usage: ExtractorUsage | undefined;
  try {
    const raw = await args.anthropic.messages.create({
      model: MEMORY_EXTRACTOR_MODEL,
      max_tokens: 1024,
      // No thinking — this is a fast structured extraction, not reasoning.
      system: args.systemPrompt,
      messages: buildExtractorMessages(args.claudeMessages),
      tools: [EXTRACT_MEMORY_TOOL],
      // Forced: the model MUST call extract_memory. It cannot reply with
      // prose, and it cannot invent a control token.
      tool_choice: { type: "tool", name: EXTRACT_MEMORY_TOOL.name },
      // deno-lint-ignore no-explicit-any
    } as any);
    const response = raw as unknown as AnthropicMessageResponse;
    usage = {
      inputTokens: response.usage?.input_tokens,
      outputTokens: response.usage?.output_tokens,
    };
    const toolInput = extractToolInput(response);
    if (!toolInput) {
      // Should be unreachable with a forced tool_choice; happens only if
      // the response was truncated at max_tokens mid-tool-call.
      return {
        ok: false,
        outcome: "claude_no_tool_use",
        detail: `blocks: ${response.content.map((b) => b.type).join(",") || "none"}`,
        usage,
      };
    }
    const memory = coerceExtractedMemory(toolInput);
    if (!memory) {
      return {
        ok: false,
        outcome: "claude_unrecognised_shape",
        detail: "Tool arguments were not an object",
        raw: toolInput,
        usage,
      };
    }
    return { ok: true, memory, raw: toolInput, usage };
  } catch (err) {
    return {
      ok: false,
      outcome: "claude_api_error",
      detail: err instanceof Error ? err.message : String(err),
      usage,
    };
  }
}
interface AnthropicMessageResponse {
  content: ReadonlyArray<AnthropicContentBlock>;
  usage?: { input_tokens?: number; output_tokens?: number };
}

export interface RunMemoryExtractionInput {
  admin: SupabaseClient;
  anthropic: Anthropic;
  agentId: string;
  /** `agents.name` slug — emitted to the handoff webhook so the consumer
   *  can route per-agent without doing a DB lookup. */
  agentName: string;
  conversationId: string;
  /** Same array we passed to the main agent — INCLUDES the assistant reply. */
  claudeMessages: ReadonlyArray<{ role: "user" | "assistant"; content: string }>;
  /** Optional outbound webhook URL fired when a lead transitions to
   *  zoom_scheduled. Missing/empty → handoff event is not announced. */
  handoffWebhookUrl?: string | null;
  /** Optional HMAC-SHA256 shared secret for signing the handoff payload. */
  handoffWebhookSecret?: string | null;
  /** Optional base URL of the dashboard (e.g. https://richer-ai-agents-hub.vercel.app).
   *  When present, the handoff payload's `conversation.dashboard_url` will be set to
   *  `<base>/conversations/<id>` so advisors can click straight into the chat. */
  dashboardBaseUrl?: string | null;
  /** Optional Langfuse handle. When present, the extraction model call is
   *  recorded as a step inside the turn's trace and an `extraction_ok`
   *  score is attached. Absent → extraction runs untraced, exactly as
   *  before. This step was invisible until 2026-07-29, which is how a
   *  ~95% failure rate survived for a month. */
  langfuse?: { client: Langfuse; traceId: string } | null;
  /** Called once, when this turn moves the lead INTO requires_human, with
   *  the sensitive flags. The bot goes silent from the next message, so a
   *  person has to know: the caller queues + alerts the operators. Absent
   *  → no alert (scripts, tests). Must not throw. */
  onSensitiveRedFlag?: (sensitiveFlags: string[]) => Promise<void>;
}

/**
 * End-to-end memory extraction. Loads the prompt, calls Claude in JSON
 * mode, upserts the result, sets a conversation tag if needed. Never
 * throws — logs every failure via logError so the operator can see what
 * went wrong from the dashboard.
 */
export async function runMemoryExtraction(input: RunMemoryExtractionInput): Promise<void> {
  // 1. Load the active memory_extractor prompt for the agent.
  const { data: prompt, error: promptErr } = await input.admin
    .from("prompts")
    .select("id, content")
    .eq("agent_id", input.agentId)
    .eq("prompt_type", MEMORY_EXTRACTOR_PROMPT_TYPE)
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (promptErr || !prompt || typeof prompt.content !== "string" || prompt.content.length === 0) {
    await logError({
      admin: input.admin,
      source: "memory-extractor",
      errorType: "missing_extractor_prompt",
      level: "warn",
      message: promptErr?.message ?? "no active memory_extractor prompt for agent",
      context: { agentId: input.agentId },
      agentId: input.agentId,
      conversationId: input.conversationId,
    });
    return;
  }

  // 2. Ask for the memory via a FORCED TOOL CALL over a flat transcript.
  //
  //    Two deliberate choices, both fixing the same historical failure
  //    (see renderTranscript for the full story):
  //      a. the chat is flattened into one user message the model READS,
  //         so it is positioned as an analyst, not as the bot mid-chat;
  //      b. tool_choice forces `extract_memory`, so the model fills a
  //         schema instead of writing JSON text — there is no string to
  //         parse, hence no parse-failure class to handle.
  const messagesForExtractor = buildExtractorMessages(input.claudeMessages);

  // Observability for this step. Until 2026-07-29 the extractor emitted
  // nothing to Langfuse, which is how a ~95% failure rate went unnoticed
  // for a month while its failures sat in error_logs behind ~8,900 rows
  // of delivery telemetry. Never throws — tracing must not break extraction.
  const extractStart = new Date();
  let extractUsage: { inputTokens?: number; outputTokens?: number } | undefined;
  const traceExtraction = async (
    outcome: string,
    output: unknown,
    ok: boolean,
  ): Promise<void> => {
    const lf = input.langfuse;
    if (!lf) return;
    const observationId = await lf.client.recordChildGeneration({
      traceId: lf.traceId,
      name: "memory-extractor",
      model: MEMORY_EXTRACTOR_MODEL,
      startTime: extractStart,
      endTime: new Date(),
      input: { system: prompt.content, messages: messagesForExtractor },
      output,
      usage: extractUsage,
      level: ok ? "DEFAULT" : "ERROR",
      statusMessage: ok ? undefined : outcome,
    });
    await lf.client.recordScores({ traceId: lf.traceId }, [
      {
        name: "extraction_ok",
        value: ok ? 1 : 0,
        dataType: "BOOLEAN",
        comment: ok ? undefined : outcome,
        ...(observationId ? { observationId } : {}),
      },
    ]);
  };

  // 3. One shared call — `callMemoryExtractor` is also what the offline
  //    validator runs, so what we validate is exactly what production does.
  //    No JSON.parse step exists any more (the SDK hands back a structured
  //    object), so `claude_invalid_json` is unreachable from this path.
  const result = await callMemoryExtractor({
    anthropic: input.anthropic,
    systemPrompt: prompt.content as string,
    claudeMessages: input.claudeMessages,
  });
  extractUsage = result.usage;

  if (!result.ok) {
    await logError({
      admin: input.admin,
      source: "memory-extractor",
      errorType: result.outcome,
      message: result.detail,
      context: {
        agentId: input.agentId,
        model: MEMORY_EXTRACTOR_MODEL,
        ...(result.raw !== undefined
          ? { raw_head: JSON.stringify(result.raw).slice(0, 200) }
          : {}),
      },
      agentId: input.agentId,
      conversationId: input.conversationId,
    });
    await traceExtraction(result.outcome, result.raw ?? { detail: result.detail }, false);
    return;
  }
  const memory = result.memory;
  await traceExtraction("ok", memory, true);

  // 4. Resolve meeting_consented_at. Read the existing row's value first
  //    so we can "lock in" the timestamp the FIRST time Claude observes
  //    consent. Subsequent turns where the bool flickers back to false do
  //    not clear the timestamp — consent observed is consent observed.
  const { data: existingMemoryRow } = await input.admin
    .from("lead_memory")
    .select("meeting_consented_at")
    .eq("conversation_id", input.conversationId)
    .maybeSingle();
  const existingConsentAt =
    (existingMemoryRow?.meeting_consented_at as string | null | undefined) ?? null;
  const meetingConsentedAt: string | null = existingConsentAt
    ?? (memory.meeting_consented ? new Date().toISOString() : null);

  // 5. Upsert into lead_memory.
  const { error: upsertErr } = await input.admin
    .from("lead_memory")
    .upsert(
      {
        conversation_id: input.conversationId,
        q1_age: memory.q1_age,
        q2_motivation: memory.q2_motivation,
        q3_dream_change: memory.q3_dream_change,
        q4_blocker: memory.q4_blocker,
        q5_urgency: memory.q5_urgency,
        q6_investment: memory.q6_investment,
        q7_email: memory.q7_email,
        meeting_consented_at: meetingConsentedAt,
        conversation_summary: memory.conversation_summary,
        red_flags: memory.red_flags.length > 0 ? memory.red_flags : null,
        notes_for_advisor: memory.notes_for_advisor,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "conversation_id" },
    );
  if (upsertErr) {
    await logError({
      admin: input.admin,
      source: "memory-extractor",
      errorType: "lead_memory_upsert_failed",
      message: upsertErr.message,
      context: { dbCode: upsertErr.code ?? null },
      agentId: input.agentId,
      conversationId: input.conversationId,
    });
    return;
  }

  // 5. Update conversation: primary_objection + (optionally) tag + stage.
  // Also pull the fields the handoff webhook needs so we don't do a 2nd
  // SELECT after the UPDATE on handoff.
  const { data: existing, error: readErr } = await input.admin
    .from("conversations")
    .select(
      "current_tag, funnel_stage, lead_phone, lead_name, source_campaign, source_funnel, created_at",
    )
    .eq("id", input.conversationId)
    .maybeSingle();
  if (readErr) {
    await logError({
      admin: input.admin,
      source: "memory-extractor",
      errorType: "conversation_read_failed",
      message: readErr.message,
      context: {},
      agentId: input.agentId,
      conversationId: input.conversationId,
    });
    return;
  }
  const currentTag = (existing?.current_tag as string | null | undefined) ?? null;
  const currentStage = (existing?.funnel_stage as string | null | undefined) ?? null;
  const leadText = input.claudeMessages
    .filter((m) => m.role === "user")
    .map((m) => m.content)
    .join("\n");
  const nextTag = decideConversationTag(memory, currentTag, leadText);
  const nextStage = decideFunnelStage(memory, currentTag, currentStage);
  const handoff = shouldTriggerZoomHandoff(
    memory,
    currentTag,
    currentStage,
    nextStage,
    meetingConsentedAt,
  );

  const conversationUpdate: Record<string, unknown> = {};
  if (memory.primary_objection) {
    conversationUpdate.primary_objection = memory.primary_objection;
  }
  if (nextTag && nextTag !== currentTag) {
    conversationUpdate.current_tag = nextTag;
  }
  if (nextStage) {
    conversationUpdate.funnel_stage = nextStage;
  }
  if (handoff) {
    // Lead just qualified — pause the auto-reply loop and tag for the
    // operator. Advisor assignment stays a separate concern (manual today;
    // automated when the Calendar/Calendly integration lands).
    conversationUpdate.current_tag = "zoom_scheduled";
    conversationUpdate.status = "paused";
    conversationUpdate.zoom_scheduled_at = new Date().toISOString();
    // Consent observed + handed off, but no actual Mooz booking was made by
    // the bot here — classify separately so it is NOT counted as an agent
    // conversion (migration 0033). This block only runs when the conversation
    // is not already in NON_HANDOFF_TAGS (incl. zoom_scheduled), so it can
    // never clobber an 'agent' attribution written by the book_meeting tool.
    conversationUpdate.zoom_booked_by = "consent_handoff";
  }
  if (Object.keys(conversationUpdate).length > 0) {
    const { error: updErr } = await input.admin
      .from("conversations")
      .update(conversationUpdate)
      .eq("id", input.conversationId);
    if (updErr) {
      await logError({
        admin: input.admin,
        source: "memory-extractor",
        errorType: "conversation_update_failed",
        message: updErr.message,
        context: { fields: Object.keys(conversationUpdate) },
        agentId: input.agentId,
        conversationId: input.conversationId,
      });
      return;
    }
  }

  if (conversationUpdate.current_tag === "requires_human" && input.onSensitiveRedFlag) {
    try {
      await input.onSensitiveRedFlag(splitRedFlags(memory.red_flags, leadText).sensitive);
    } catch (alertErr) {
      console.error(
        `[extractMemory] onSensitiveRedFlag threw: ${alertErr instanceof Error ? alertErr.message : String(alertErr)}`,
      );
    }
  }

  // 6. Handoff fan-out webhook. Fires ONCE per lead, on the same turn the
  //    funnel transitions to done. Downstream consumers (Make.com → Mooz,
  //    Fireberry, advisor notifications) all subscribe to the same payload.
  //    Best-effort: a failure here does not roll back the DB update — the
  //    lead is still tagged zoom_scheduled, the operator just gets a DLQ
  //    entry to replay manually.
  if (handoff) {
    const zoomScheduledAt = conversationUpdate.zoom_scheduled_at as string;
    if (!input.handoffWebhookUrl) {
      await logError({
        admin: input.admin,
        source: "memory-extractor",
        errorType: "handoff_webhook_url_missing",
        level: "warn",
        message:
          "lead reached zoom_scheduled but HANDOFF_WEBHOOK_URL is not configured \u2014 downstream automations will not fire",
        context: { conversationId: input.conversationId },
        agentId: input.agentId,
        conversationId: input.conversationId,
      });
    } else {
      // Read meeting config from the agent row so the payload includes the
      // values Make.com needs without hardcoding them into the bot. Defaults
      // (null id / 30 min) keep older agents working if config isn't seeded.
      const { data: agentRow } = await input.admin
        .from("agents")
        .select("meeting_type_id, meeting_duration_minutes, mooz_product_code")
        .eq("id", input.agentId)
        .maybeSingle();
      const meetingTypeId =
        (agentRow?.meeting_type_id as string | null | undefined) ?? null;
      const meetingDurationMinutes =
        (agentRow?.meeting_duration_minutes as number | null | undefined) ?? 30;
      const meetingEndAtIso = new Date(
        new Date(zoomScheduledAt).getTime() + meetingDurationMinutes * 60_000,
      ).toISOString();
      const dashboardBase = input.dashboardBaseUrl?.replace(/\/$/, "") ?? null;
      const il = formatJerusalemTime(zoomScheduledAt);
      const ilEnd = formatJerusalemTime(meetingEndAtIso);
      const conversationViewUrl = await buildConversationViewUrlSafe(
        Deno.env.get("DASHBOARD_BASE_URL"),
        (existing?.lead_phone as string | null | undefined) ?? null,
        (agentRow?.mooz_product_code as string | null | undefined) ?? null,
        Deno.env.get("EMBED_LINK_SECRET"),
      );
      const handoffConv: HandoffConversation = {
        id: input.conversationId,
        lead_phone: (existing?.lead_phone as string | null | undefined) ?? "",
        lead_name: (existing?.lead_name as string | null | undefined) ?? null,
        status: "paused",
        current_tag: "zoom_scheduled",
        funnel_stage: "done",
        zoom_scheduled_at: zoomScheduledAt,
        qualified_at_il_date: il.date,
        qualified_at_il_time: il.time,
        qualified_at_il_datetime: il.datetime,
        meeting_type_id: meetingTypeId,
        meeting_duration_minutes: meetingDurationMinutes,
        meeting_end_at: meetingEndAtIso,
        meeting_end_at_il_datetime: ilEnd.datetime,
        source_campaign: (existing?.source_campaign as string | null | undefined) ?? null,
        source_funnel: (existing?.source_funnel as string | null | undefined) ?? null,
        created_at: (existing?.created_at as string | null | undefined) ?? null,
        dashboard_url: dashboardBase ? `${dashboardBase}/conversations/${input.conversationId}` : null,
        conversation_view_url: conversationViewUrl,
      };
      const handoffMem: HandoffLeadMemory = {
        q1_age: memory.q1_age,
        q2_motivation: memory.q2_motivation,
        q3_dream_change: memory.q3_dream_change,
        q4_blocker: memory.q4_blocker,
        q5_urgency: memory.q5_urgency,
        q6_investment: memory.q6_investment,
        q7_email: memory.q7_email,
        meeting_consented_at: meetingConsentedAt,
        conversation_summary: memory.conversation_summary,
        primary_objection: memory.primary_objection,
        red_flags: memory.red_flags,
        notes_for_advisor: memory.notes_for_advisor,
      };
      const payload = buildHandoffPayload({
        agentId: input.agentId,
        agentName: input.agentName,
        conversation: handoffConv,
        leadMemory: handoffMem,
        now: zoomScheduledAt,
      });
      const fireResult = await fireHandoffWebhook({
        url: input.handoffWebhookUrl,
        secret: input.handoffWebhookSecret ?? null,
        payload,
      });
      if (!fireResult.ok) {
        await logError({
          admin: input.admin,
          source: "memory-extractor",
          errorType: "handoff_webhook_failed",
          message: `handoff webhook failed status=${fireResult.status} attempts=${fireResult.attempts} terminal=${fireResult.terminal}`,
          context: {
            status: fireResult.status,
            body: fireResult.errorBody,
            attempts: fireResult.attempts,
            terminal: fireResult.terminal,
          },
          agentId: input.agentId,
          conversationId: input.conversationId,
        });
        await enqueueFailedMessage({
          admin: input.admin,
          source: "memory-extractor",
          errorType: "handoff_webhook_failed",
          errorDetail: fireResult.errorBody,
          payload: payload as unknown as Record<string, unknown>,
          agentId: input.agentId,
          conversationId: input.conversationId,
        });
      }
    }
  }
}
