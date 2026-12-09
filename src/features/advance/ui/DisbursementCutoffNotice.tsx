import { Clock } from "lucide-react";
import { useNow } from "@/hooks/useNow";
import {
  DISBURSEMENT_SCHEDULE,
  formatCutoffRelative,
  formatTimeUntilCutoff,
  getDisbursementCutoff,
} from "@/shared/config/disbursementSchedule";

type DisbursementCutoffNoticeProps = {
  /** False si hoy no puede pedir: se informa el horario sin prometer un envío. */
  canRequestToday: boolean;
};

export function DisbursementCutoffNotice({
  canRequestToday,
}: DisbursementCutoffNoticeProps) {
  const now = useNow();
  const cutoff = getDisbursementCutoff(now);
  const timeLeft = formatTimeUntilCutoff(cutoff, now);

  return (
    <section
      aria-label="Horarios de transferencia"
      className="rounded-xl border border-primary/15 bg-primary/[0.04] p-4"
    >
      <div className="flex items-start gap-3">
        <Clock className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
        <div className="min-w-0 flex-1">
          {canRequestToday ? (
            <>
              <p className="text-sm font-semibold leading-snug text-foreground">
                Si lo pides ahora, te lo enviamos{" "}
                {formatCutoffRelative(cutoff, now)}
              </p>
              {timeLeft ? (
                <p className="mt-0.5 text-sm text-muted-foreground">
                  Te quedan{" "}
                  <span className="font-semibold text-foreground">{timeLeft}</span>{" "}
                  para alcanzar este corte.
                </p>
              ) : null}
            </>
          ) : (
            <p className="text-sm font-semibold leading-snug text-foreground">
              Horarios en los que enviamos el dinero
            </p>
          )}

          <dl className="mt-3 space-y-1 border-t border-primary/10 pt-3 text-sm">
            {DISBURSEMENT_SCHEDULE.map(({ days, hours }) => (
              <div key={days} className="flex flex-wrap justify-between gap-x-4">
                <dt className="text-muted-foreground">{days}</dt>
                <dd className="font-medium text-foreground">{hours}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            Domingos y festivos no hay envíos: pasan al siguiente día hábil. El
            envío depende de que tu solicitud sea aprobada, y tu banco puede
            tardar un poco más en mostrar el dinero.
          </p>
        </div>
      </div>
    </section>
  );
}
