// ⚠️ AGNOSTIC — cortes de transferencia de adelantos (los pagos se hacen a mano)
//
// Lunes a viernes: 12:00 m. y 4:00 p. m. Sábados: 12:00 m.
// Domingos y festivos de Colombia no hay cortes: pasa al siguiente día hábil.
// Todo se calcula en hora de Colombia, sin importar la zona del dispositivo.

/** Hora (0-23) de cada corte según el día de la semana (0 = domingo). */
const CUTOFF_HOURS_BY_WEEKDAY: Record<number, readonly number[]> = {
  0: [],
  1: [12, 16],
  2: [12, 16],
  3: [12, 16],
  4: [12, 16],
  5: [12, 16],
  6: [12],
};

export const DISBURSEMENT_SCHEDULE = [
  { days: "Lunes a viernes", hours: "12:00 m. y 4:00 p. m." },
  { days: "Sábados", hours: "12:00 m." },
] as const;

const DISBURSEMENT_SCHEDULE_SUMMARY =
  "lunes a viernes a las 12:00 m. y 4:00 p. m., y sábados a las 12:00 m.";

/** Los pagos se hacen en cortes fijos: no se promete una hora distinta. */
export const TRANSFER_SCHEDULE_NOTE = `Enviamos las transferencias de ${DISBURSEMENT_SCHEDULE_SUMMARY}`;

const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;
/** Colombia no tiene horario de verano: siempre UTC-5. */
const COLOMBIA_OFFSET_MS = 5 * HOUR_MS;

/** Inicio del día de Colombia, expresado como medianoche UTC de esa fecha. */
function colombiaDay(instant: Date): number {
  const local = instant.getTime() - COLOMBIA_OFFSET_MS;
  return Math.floor(local / DAY_MS) * DAY_MS;
}

/** Domingo de Pascua (algoritmo de Meeus). */
function easterSunday(year: number): number {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return Date.UTC(year, month - 1, day);
}

function nextMonday(day: number): number {
  return day + ((8 - new Date(day).getUTCDay()) % 7) * DAY_MS;
}

function buildColombianHolidays(year: number): Set<number> {
  const fixed = [[0, 1], [4, 1], [6, 20], [7, 7], [11, 8], [11, 25]];
  // Ley Emiliani: se trasladan al lunes siguiente.
  const movable = [[0, 6], [2, 19], [5, 29], [7, 15], [9, 12], [10, 1], [10, 11]];
  const easter = easterSunday(year);
  return new Set([
    ...fixed.map(([month, day]) => Date.UTC(year, month, day)),
    ...movable.map(([month, day]) => nextMonday(Date.UTC(year, month, day))),
    // Jueves y Viernes Santo, Ascensión, Corpus Christi y Sagrado Corazón.
    ...[-3, -2, 43, 64, 71].map((offset) => easter + offset * DAY_MS),
  ]);
}

const holidaysByYear = new Map<number, Set<number>>();

function isColombianHoliday(day: number): boolean {
  const year = new Date(day).getUTCFullYear();
  let holidays = holidaysByYear.get(year);
  if (!holidays) {
    holidays = buildColombianHolidays(year);
    holidaysByYear.set(year, holidays);
  }
  return holidays.has(day);
}

/**
 * Corte en el que entra una solicitud: el primero posterior a ese momento.
 * A la hora exacta del corte ya no alcanza y pasa al siguiente.
 */
export function getDisbursementCutoff(requestedAt: Date): Date {
  const firstDay = colombiaDay(requestedAt);

  for (let offset = 0; offset < 15; offset += 1) {
    const day = firstDay + offset * DAY_MS;
    if (isColombianHoliday(day)) continue;

    for (const hour of CUTOFF_HOURS_BY_WEEKDAY[new Date(day).getUTCDay()]) {
      const cutoff = day + hour * HOUR_MS + COLOMBIA_OFFSET_MS;
      if (cutoff > requestedAt.getTime()) return new Date(cutoff);
    }
  }

  throw new Error("No se encontró un corte de transferencia");
}

function cutoffHourLabel(cutoff: Date): string {
  const hour = new Date(cutoff.getTime() - COLOMBIA_OFFSET_MS).getUTCHours();
  return hour === 12 ? "12:00 m." : `${hour - 12}:00 p. m.`;
}

function cutoffDateLabel(cutoff: Date): string {
  return new Intl.DateTimeFormat("es-CO", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "America/Bogota",
  })
    .format(cutoff)
    .replace(",", "");
}

/** "miércoles 9 de diciembre, corte de las 4:00 p. m." (para recibos y avisos guardados) */
export function formatCutoffDate(cutoff: Date): string {
  return `${cutoffDateLabel(cutoff)}, corte de las ${cutoffHourLabel(cutoff)}`;
}

/** "hoy en el corte de las 4:00 p. m." (para pantallas que se actualizan solas) */
export function formatCutoffRelative(cutoff: Date, now: Date): string {
  const days = (colombiaDay(cutoff) - colombiaDay(now)) / DAY_MS;
  const dayLabel =
    days === 0
      ? "hoy"
      : days === 1
        ? "mañana"
        : `el ${cutoffDateLabel(cutoff)}`;
  return `${dayLabel} en el corte de las ${cutoffHourLabel(cutoff)}`;
}

/** "1 h 20 min"; null si el corte no es hoy. */
export function formatTimeUntilCutoff(cutoff: Date, now: Date): string | null {
  const minutes = Math.ceil((cutoff.getTime() - now.getTime()) / 60_000);
  if (minutes <= 0 || colombiaDay(cutoff) !== colombiaDay(now)) return null;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

export type DisbursementProgress = "programado" | "en_proceso" | "demorado";

/**
 * Cómo va el envío de una solicitud que aún no se ha transferido. Pasado su corte
 * está en proceso; si llega otro corte sin pagarse, ya se demoró: no se le inventa
 * una fecha nueva al empleado.
 */
export function getDisbursementProgress(
  requestedAt: Date,
  now: Date,
): { progress: DisbursementProgress; cutoff: Date } {
  const cutoff = getDisbursementCutoff(requestedAt);
  if (now < cutoff) return { progress: "programado", cutoff };
  const following = getDisbursementCutoff(cutoff);
  return { progress: now < following ? "en_proceso" : "demorado", cutoff };
}

/** Frase para el empleado sobre una solicitud pendiente de transferencia. */
export function describePendingDisbursement(requestedAt: Date, now: Date): string {
  const { progress, cutoff } = getDisbursementProgress(requestedAt, now);
  if (progress === "programado") {
    return `Envío previsto: ${formatCutoffRelative(cutoff, now)}`;
  }
  if (progress === "en_proceso") {
    return `En proceso desde el corte de las ${cutoffHourLabel(cutoff)}`;
  }
  return "Está tardando más de lo previsto. Escríbenos en Mi soporte";
}
