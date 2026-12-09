import { describe, expect, it } from "vitest";
import { formatDate } from "./dates";

describe("formatDate", () => {
  it("no corre un día las fechas sin hora", () => {
    expect(formatDate("2026-12-30")).toMatch(/^30 /);
  });
});
