import { describe, expect, it, vi, afterEach } from "vitest";
import {
  buildWhatsAppSupportUrl,
  getWhatsAppSupportPhone,
} from "./supportContact";

describe("supportContact", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("builds wa.me url with encoded message", () => {
    const url = buildWhatsAppSupportUrl("573154689544", "Hola soporte");
    expect(url).toBe(
      "https://wa.me/573154689544?text=" + encodeURIComponent("Hola soporte"),
    );
  });

  it("strips non-digits from phone", () => {
    const url = buildWhatsAppSupportUrl("+57 315 468 9544", "");
    expect(url).toBe("https://wa.me/573154689544");
  });

  it("uses the hardcoded support phone and ignores VITE_WHATSAPP_SUPPORT_PHONE", () => {
    vi.stubEnv("VITE_WHATSAPP_SUPPORT_PHONE", "+57 311 999 8877");
    expect(getWhatsAppSupportPhone()).toBe("573154689544");
    expect(buildWhatsAppSupportUrl()).toContain("https://wa.me/573154689544");
  });
});
