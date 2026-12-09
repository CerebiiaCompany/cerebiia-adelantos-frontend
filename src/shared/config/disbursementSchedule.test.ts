import { describe, expect, it } from "vitest";
import {
  describePendingDisbursement,
  formatCutoffDate,
  formatCutoffRelative,
  formatTimeUntilCutoff,
  getDisbursementCutoff,
  getDisbursementProgress,
} from "./disbursementSchedule";

/** Hora de Colombia. */
const co = (iso: string) => new Date(`${iso}:00-05:00`);

describe("cortes de transferencia", () => {
  it.each([
    ["miércoles antes del mediodía", "2026-12-09T11:59", "2026-12-09T12:00"],
    ["justo a las 12 ya no alcanza", "2026-12-09T12:00", "2026-12-09T16:00"],
    ["después del último corte", "2026-12-09T16:00", "2026-12-10T12:00"],
    ["viernes en la noche pasa al sábado", "2026-12-11T20:00", "2026-12-12T12:00"],
    ["sábado en la tarde pasa al lunes", "2026-12-12T12:30", "2026-12-14T12:00"],
    ["domingo pasa al lunes", "2026-12-13T09:00", "2026-12-14T12:00"],
    ["festivo fijo (8 dic)", "2026-12-08T09:00", "2026-12-09T12:00"],
    ["festivo entre semana (25 dic)", "2026-12-24T17:00", "2026-12-26T12:00"],
    ["cambio de año", "2026-12-31T17:00", "2027-01-02T12:00"],
    ["puente de Reyes trasladado (12 ene)", "2026-01-10T13:00", "2026-01-13T12:00"],
    ["Semana Santa (2 y 3 abr)", "2026-04-01T17:00", "2026-04-04T12:00"],
  ])("%s", (_caso, pedido, corte) => {
    expect(getDisbursementCutoff(co(pedido))).toEqual(co(corte));
  });

  it("usa la hora de Colombia aunque el dispositivo esté en otra zona", () => {
    // 23:30 del viernes en Colombia ya es sábado en UTC.
    expect(getDisbursementCutoff(new Date("2026-12-12T04:30:00Z"))).toEqual(
      co("2026-12-12T12:00"),
    );
  });

  it("redacta el corte y el tiempo que falta", () => {
    const now = co("2026-12-09T10:40");
    const cutoff = getDisbursementCutoff(now);
    expect(formatCutoffRelative(cutoff, now)).toBe("hoy en el corte de las 12:00 m.");
    expect(formatTimeUntilCutoff(cutoff, now)).toBe("1 h 20 min");
    expect(formatCutoffDate(cutoff)).toContain("9 de diciembre, corte de las 12:00 m.");

    const noche = co("2026-12-09T18:00");
    const manana = getDisbursementCutoff(noche);
    expect(formatCutoffRelative(manana, noche)).toBe("mañana en el corte de las 12:00 m.");
    expect(formatTimeUntilCutoff(manana, noche)).toBeNull();
  });

  it("no promete una hora que ya pasó", () => {
    const pedido = co("2026-12-09T11:00");
    expect(getDisbursementProgress(pedido, co("2026-12-09T11:30")).progress).toBe("programado");
    expect(describePendingDisbursement(pedido, co("2026-12-09T12:20"))).toBe(
      "En proceso desde el corte de las 12:00 m.",
    );
    expect(describePendingDisbursement(pedido, co("2026-12-09T16:30"))).toContain("Mi soporte");
  });
});
