import { describe, expect, it } from "vitest";

import { isReachableZoomLead, needsReactivationAfterSend } from "./zoomLeadBroadcast.ts";

const NOW = new Date("2026-11-29T12:00:00Z");
const PAST = "2026-11-20T10:00:00Z";
const FUTURE = "2026-12-02T10:00:00Z";

describe("isReachableZoomLead", () => {
  it("past zoom, paused → reachable", () => {
    expect(isReachableZoomLead({ status: "paused", tag: "zoom_scheduled", zoomScheduledAt: PAST }, NOW)).toBe(true);
  });

  it("past zoom, active → reachable", () => {
    expect(isReachableZoomLead({ status: "active", tag: "zoom_scheduled", zoomScheduledAt: PAST }, NOW)).toBe(true);
  });

  it("upcoming zoom → not reachable", () => {
    expect(isReachableZoomLead({ status: "paused", tag: "zoom_scheduled", zoomScheduledAt: FUTURE }, NOW)).toBe(false);
  });

  it("unknown or garbage meeting time → not reachable (fail closed)", () => {
    expect(isReachableZoomLead({ status: "paused", tag: "zoom_scheduled", zoomScheduledAt: null }, NOW)).toBe(false);
    expect(isReachableZoomLead({ status: "paused", tag: "zoom_scheduled", zoomScheduledAt: "nope" }, NOW)).toBe(false);
  });

  it("other blocking tags never become reachable", () => {
    for (const tag of ["opted_out", "underage", "requires_human"]) {
      expect(isReachableZoomLead({ status: "active", tag, zoomScheduledAt: PAST }, NOW)).toBe(false);
    }
  });

  it("completed conversation stays blocked", () => {
    expect(isReachableZoomLead({ status: "completed", tag: "zoom_scheduled", zoomScheduledAt: PAST }, NOW)).toBe(false);
  });
});

describe("needsReactivationAfterSend", () => {
  it("only paused zoom conversations", () => {
    expect(needsReactivationAfterSend({ status: "paused", tag: "zoom_scheduled" })).toBe(true);
    expect(needsReactivationAfterSend({ status: "active", tag: "zoom_scheduled" })).toBe(false);
    expect(needsReactivationAfterSend({ status: "paused", tag: "opted_out" })).toBe(false);
  });
});
