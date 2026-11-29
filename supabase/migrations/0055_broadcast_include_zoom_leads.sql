-- 0055_broadcast_include_zoom_leads.sql
--
-- Lets an operator include leads who already had a Zoom (current_tag =
-- 'zoom_scheduled') in a WIDE BROADCAST, and only there.
--
--   1. broadcasts.include_zoom_leads (default false). broadcast-enqueue and the
--      dispatcher read it; every existing broadcast and every non-broadcast send
--      (first-touch, CRM warming, re-engagement) keeps blocking zoom leads.
--   2. template_funnel(): for sends that belong to a zoom-inclusive broadcast, a
--      zoom counts only if its meeting is AFTER the broadcast went out —
--      otherwise every recipient would show up as a "zoom" from their old
--      booking. For all other sends the result is byte-for-byte what 0053
--      returned (zoom_floor is NULL there).
--
-- Additive and idempotent (scripts/db/apply.ts has no migration tracking).

ALTER TABLE public.broadcasts
  ADD COLUMN IF NOT EXISTS include_zoom_leads boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN public.broadcasts.include_zoom_leads IS
  'When true, leads tagged zoom_scheduled whose meeting is already in the past are reachable by this broadcast (and their paused conversation is re-activated on send). Default false = old behavior.';

-- Same signature and return type as 0053, so CREATE OR REPLACE is enough.
CREATE OR REPLACE FUNCTION public.template_funnel(
  p_agent_id     uuid,
  p_from         timestamptz DEFAULT NULL,
  p_to           timestamptz DEFAULT NULL,
  p_broadcast_id uuid        DEFAULT NULL
)
RETURNS TABLE (
  template_name                text,
  sent                         integer,
  delivered                    integer,
  read                         integer,
  answered                     integer,
  agent_zoom                   integer,
  self_zoom                    integer,
  consent_handoff              integer,
  legacy_zoom                  integer,
  failed                       integer,
  delivered_rate_pct           numeric,
  read_rate_pct                numeric,
  answered_rate_pct            numeric,
  agent_zoom_per_answered_pct  numeric,
  agent_zoom_per_sent_pct      numeric,
  refused                      integer,
  refused_marketing_limit      integer,
  refused_rate_pct             numeric
)
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  WITH
  outcomes AS (
    SELECT
      regexp_replace(c.lead_phone, '\D', '', 'g') AS k,
      bool_or(c.last_inbound_at IS NOT NULL)      AS answered,
      max(
        CASE
          WHEN c.zoom_booked_by = 'agent'           THEN 4
          WHEN c.zoom_booked_by = 'self'            THEN 3
          WHEN c.zoom_booked_by = 'consent_handoff' THEN 2
          WHEN c.current_tag    = 'zoom_scheduled'  THEN 1  -- legacy (pre-attribution)
          ELSE 0
        END
      )                                            AS zoom_rank,
      max(c.zoom_scheduled_at)                     AS last_zoom_at
    FROM public.conversations c
    WHERE c.agent_id = p_agent_id
    GROUP BY 1
  ),
  sends AS (
    SELECT
      sm.template_name,
      regexp_replace(sm.lead_phone, '\D', '', 'g') AS k,
      bool_or(
        sm.status = 'sent' AND sm.sent_at IS NOT NULL
        AND (p_from IS NULL OR sm.sent_at >= p_from)
        AND (p_to   IS NULL OR sm.sent_at <= p_to)
      ) AS is_sent,
      bool_or(
        sm.status = 'sent' AND sm.sent_at IS NOT NULL
        AND (p_from IS NULL OR sm.sent_at >= p_from)
        AND (p_to   IS NULL OR sm.sent_at <= p_to)
        AND (sm.delivered_at IS NOT NULL OR sm.read_at IS NOT NULL)
      ) AS is_delivered,
      bool_or(
        sm.status = 'sent' AND sm.sent_at IS NOT NULL
        AND (p_from IS NULL OR sm.sent_at >= p_from)
        AND (p_to   IS NULL OR sm.sent_at <= p_to)
        AND sm.read_at IS NOT NULL
      ) AS is_read,
      bool_or(
        sm.status = 'failed'
        AND (p_from IS NULL OR sm.created_at >= p_from)
        AND (p_to   IS NULL OR sm.created_at <= p_to)
      ) AS is_failed,
      bool_or(
        sm.status = 'sent' AND sm.sent_at IS NOT NULL
        AND (p_from IS NULL OR sm.sent_at >= p_from)
        AND (p_to   IS NULL OR sm.sent_at <= p_to)
        AND sm.meta_failed_at IS NOT NULL
      ) AS has_refusal,
      bool_or(
        sm.status = 'sent' AND sm.sent_at IS NOT NULL
        AND (p_from IS NULL OR sm.sent_at >= p_from)
        AND (p_to   IS NULL OR sm.sent_at <= p_to)
        AND sm.meta_failed_at IS NOT NULL
        AND sm.meta_error_code = 131049
      ) AS has_limit_refusal,
      -- Earliest send of a zoom-inclusive broadcast to this phone. NULL for
      -- every other send, which leaves the zoom columns exactly as in 0053.
      min(sm.sent_at) FILTER (WHERE b.include_zoom_leads) AS zoom_floor
    FROM public.scheduled_messages sm
    LEFT JOIN public.broadcasts b ON b.id = sm.broadcast_id
    WHERE sm.agent_id = p_agent_id
      AND (p_broadcast_id IS NULL OR sm.broadcast_id = p_broadcast_id)
    GROUP BY 1, 2
  ),
  joined AS (
    SELECT
      s.template_name,
      s.is_sent,
      s.is_delivered,
      s.is_read,
      s.is_failed,
      (s.has_refusal       AND NOT s.is_delivered)       AS is_refused,
      (s.has_limit_refusal AND NOT s.is_delivered)       AS is_limit_refused,
      (s.is_sent AND COALESCE(o.answered, false))        AS is_answered,
      CASE
        WHEN NOT s.is_sent THEN 0
        -- Zoom-inclusive broadcast: only a meeting booked for after the send.
        WHEN s.zoom_floor IS NOT NULL
             AND (o.last_zoom_at IS NULL OR o.last_zoom_at <= s.zoom_floor) THEN 0
        ELSE COALESCE(o.zoom_rank, 0)
      END                                                AS zoom_rank
    FROM sends s
    LEFT JOIN outcomes o ON o.k = s.k
  ),
  agg AS (
    SELECT
      j.template_name,
      count(*) FILTER (WHERE j.is_sent)          AS sent,
      count(*) FILTER (WHERE j.is_delivered)     AS delivered,
      count(*) FILTER (WHERE j.is_read)          AS read,
      count(*) FILTER (WHERE j.is_answered)      AS answered,
      count(*) FILTER (WHERE j.zoom_rank = 4)    AS agent_zoom,
      count(*) FILTER (WHERE j.zoom_rank = 3)    AS self_zoom,
      count(*) FILTER (WHERE j.zoom_rank = 2)    AS consent_handoff,
      count(*) FILTER (WHERE j.zoom_rank = 1)    AS legacy_zoom,
      count(*) FILTER (WHERE j.is_failed)        AS failed,
      count(*) FILTER (WHERE j.is_refused)       AS refused,
      count(*) FILTER (WHERE j.is_limit_refused) AS refused_marketing_limit
    FROM joined j
    GROUP BY 1
  )
  SELECT
    a.template_name,
    a.sent::int, a.delivered::int, a.read::int, a.answered::int,
    a.agent_zoom::int, a.self_zoom::int, a.consent_handoff::int,
    a.legacy_zoom::int, a.failed::int,
    CASE WHEN a.sent = 0     THEN 0 ELSE round(a.delivered::numeric  / a.sent     * 1000) / 10 END AS delivered_rate_pct,
    CASE WHEN a.sent = 0     THEN 0 ELSE round(a.read::numeric       / a.sent     * 1000) / 10 END AS read_rate_pct,
    CASE WHEN a.sent = 0     THEN 0 ELSE round(a.answered::numeric   / a.sent     * 1000) / 10 END AS answered_rate_pct,
    CASE WHEN a.answered = 0 THEN 0 ELSE round(a.agent_zoom::numeric / a.answered * 1000) / 10 END AS agent_zoom_per_answered_pct,
    CASE WHEN a.sent = 0     THEN 0 ELSE round(a.agent_zoom::numeric / a.sent     * 1000) / 10 END AS agent_zoom_per_sent_pct,
    a.refused::int, a.refused_marketing_limit::int,
    CASE WHEN a.sent = 0     THEN 0 ELSE round(a.refused::numeric    / a.sent     * 1000) / 10 END AS refused_rate_pct
  FROM agg a
  WHERE a.sent > 0 OR a.failed > 0
  ORDER BY a.sent DESC, a.template_name ASC;
$$;

REVOKE EXECUTE ON FUNCTION public.template_funnel(uuid, timestamptz, timestamptz, uuid) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.template_funnel(uuid, timestamptz, timestamptz, uuid) TO authenticated;
