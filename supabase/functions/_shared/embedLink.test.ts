import { afterEach, describe, expect, it, vi } from "vitest";
import { buildConversationViewUrlSafe, buildEmbedUrl, signEmbedToken, verifyEmbedSig } from "./embedLink.ts";

const SECRET = "test-secret-123";

describe("signEmbedToken", () => {
  it("returns a stable hex signature for the same phone+product", async () => {
    const a = await signEmbedToken("0525188599", "B", SECRET);
    const b = await signEmbedToken("+972525188599", "B", SECRET);
    expect(a).not.toBeNull();
    expect(a).toBe(b); // phone is normalized before signing
    expect(a).toMatch(/^[0-9a-f]{64}$/);
  });

  it("returns null for an invalid phone", async () => {
    expect(await signEmbedToken("hello", "B", SECRET)).toBeNull();
  });

  it("returns null for an unknown product", async () => {
    expect(await signEmbedToken("0525188599", "X", SECRET)).toBeNull();
  });
});

describe("verifyEmbedSig", () => {
  it("accepts a signature it produced", async () => {
    const sig = await signEmbedToken("972525188599", "R", SECRET);
    expect(await verifyEmbedSig("972525188599", "R", sig!, SECRET)).toBe(true);
  });

  it("rejects a tampered signature", async () => {
    const sig = await signEmbedToken("972525188599", "R", SECRET);
    const bad = sig!.slice(0, -1) + (sig!.endsWith("0") ? "1" : "0");
    expect(await verifyEmbedSig("972525188599", "R", bad, SECRET)).toBe(false);
  });

  it("rejects when the product is swapped", async () => {
    const sig = await signEmbedToken("972525188599", "B", SECRET);
    expect(await verifyEmbedSig("972525188599", "R", sig!, SECRET)).toBe(false);
  });

  it("rejects an invalid phone outright", async () => {
    expect(await verifyEmbedSig("nope", "B", "deadbeef", SECRET)).toBe(false);
  });
});

describe("buildEmbedUrl", () => {
  it("builds a canonical URL with normalized phone", async () => {
    const url = await buildEmbedUrl("https://app.example.com/", "0525188599", "B", SECRET);
    expect(url).not.toBeNull();
    expect(url).toMatch(
      /^https:\/\/app\.example\.com\/embed\/c\?p=972525188599&product=B&sig=[0-9a-f]{64}$/,
    );
  });

  it("returns null for an invalid phone", async () => {
    expect(await buildEmbedUrl("https://x.com", "bad", "B", SECRET)).toBeNull();
  });
});

describe("buildConversationViewUrlSafe", () => {
  it("equals buildEmbedUrl when all inputs present", async () => {
    const a = await buildConversationViewUrlSafe("https://app.example.com/", "+972525188599", "B", SECRET);
    const b = await buildEmbedUrl("https://app.example.com/", "+972525188599", "B", SECRET);
    expect(a).toBe(b);
    expect(a).toContain("/embed/c?p=972525188599&product=B&sig=");
  });
  it("returns null when any input is missing or phone invalid", async () => {
    expect(await buildConversationViewUrlSafe(null, "0525188599", "B", SECRET)).toBeNull();
    expect(await buildConversationViewUrlSafe("https://x.com", "", "B", SECRET)).toBeNull();
    expect(await buildConversationViewUrlSafe("https://x.com", "0525188599", null, SECRET)).toBeNull();
    expect(await buildConversationViewUrlSafe("https://x.com", "0525188599", "B", undefined)).toBeNull();
    expect(await buildConversationViewUrlSafe("https://x.com", "bad", "B", SECRET)).toBeNull();
  });
  describe("QA-HUD-1/2 warn on silent null", () => {
    afterEach(() => vi.restoreAllMocks());
    it("warns (without PII/secret) when env configured but product missing", async () => {
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      expect(await buildConversationViewUrlSafe("https://x.com", "0525188599", null, SECRET)).toBeNull();
      expect(warn).toHaveBeenCalledTimes(1);
      const msg = String(warn.mock.calls[0][0]);
      expect(msg).toContain("missing: product");
      expect(msg).not.toContain("0525188599");
      expect(msg).not.toContain(SECRET);
    });
    it("stays quiet when env itself is not configured", async () => {
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      expect(await buildConversationViewUrlSafe(undefined, "0525188599", "B", undefined)).toBeNull();
      expect(warn).not.toHaveBeenCalled();
    });
  });
});
