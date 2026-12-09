import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  PauseCircle,
  Wallet,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type {
  AlertaCobroEmpresaDTO,
  EstadoCarteraEmpresa,
  EstadoPeriodoCobro,
  PeriodoCobroEmpresaDTO,
} from "@/shared/api/types/adelanto";
import { formatCOP } from "@/shared/lib";
import { cn } from "@/lib/utils";
import { useEmpresaEstadoCuenta } from "../../model/useEmpresaEstadoCuenta";
import { EmployerPanelUnavailableNotice } from "../EmployerPanelUnavailableNotice";

const MESES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];

const CARTERA_LABEL: Record<EstadoCarteraEmpresa, string> = {
  al_dia: "Al día",
  por_vencer: "Pago pendiente (dentro del plazo)",
  en_gracia: "Pago vencido",
  en_mora: "En mora",
};

const CARTERA_CLASS: Record<EstadoCarteraEmpresa, string> = {
  al_dia: "border-emerald-200 bg-emerald-50 text-emerald-700",
  por_vencer: "border-sky-200 bg-sky-50 text-sky-700",
  en_gracia: "border-amber-200 bg-amber-50 text-amber-800",
  en_mora: "border-red-200 bg-red-50 text-red-700",
};

const PERIODO_LABEL: Record<EstadoPeriodoCobro, string> = {
  en_curso: "Mes en curso",
  por_vencer: "Por pagar",
  en_gracia: "Vencido",
  en_mora: "En mora",
  pagado: "Pagado a tiempo",
  pagado_tarde: "Pagado con retraso",
  saldado_inicial: "Saldado",
};

const PERIODO_CLASS: Record<EstadoPeriodoCobro, string> = {
  en_curso: "border-border bg-muted/50 text-muted-foreground",
  por_vencer: "border-sky-200 bg-sky-50 text-sky-700",
  en_gracia: "border-amber-200 bg-amber-50 text-amber-800",
  en_mora: "border-red-200 bg-red-50 text-red-700",
  pagado: "border-emerald-200 bg-emerald-50 text-emerald-700",
  pagado_tarde: "border-amber-200 bg-amber-50 text-amber-800",
  saldado_inicial: "border-border bg-muted/50 text-muted-foreground",
};

function fmtPeriodo(periodo: string): string {
  const [anio, mes] = periodo.split("-").map(Number);
  return `${MESES[mes - 1] ?? periodo} ${anio}`;
}

function nombreAlerta(a: AlertaCobroEmpresaDTO): string {
  return a.concepto === "saldo"
    ? "Saldo de un pago anterior"
    : fmtPeriodo(a.periodo);
}

function fmtFecha(iso: string | null): string {
  if (!iso) return "—";
  return new Date(`${iso}T12:00:00`).toLocaleDateString("es-CO", {
    dateStyle: "medium",
  });
}

function fmtDiasVsVencimiento(dias: number | null): string {
  if (dias === null) return "";
  if (dias === 0) return "el día del vencimiento";
  return dias < 0
    ? `${-dias} día(s) antes del vencimiento`
    : `${dias} día(s) de retraso`;
}

/** Estado de cuenta de la empresa con ZÜPA (proveedor de los adelantos). */
export function EstadoCuentaCerebiiaCard() {
  const { data, isLoading, isError, refetch } = useEmpresaEstadoCuenta();

  if (isLoading) {
    return <Skeleton className="h-64 w-full rounded-2xl" />;
  }
  if (isError || !data) {
    return (
      <EmployerPanelUnavailableNotice
        message="No pudimos cargar tu estado de cuenta con ZÜPA."
        onRetry={() => void refetch()}
      />
    );
  }

  const comp = data.comportamiento;
  const periodos = data.periodos.filter((p) => p.estado !== "en_curso");
  const enCurso = data.periodos.find((p) => p.estado === "en_curso");

  return (
    <Card className="rounded-2xl">
      <CardHeader className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Wallet className="size-5 text-primary" />
            Estado de cuenta con ZÜPA
          </CardTitle>
          <span
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-semibold",
              CARTERA_CLASS[data.estado_cartera],
            )}
          >
            {CARTERA_LABEL[data.estado_cartera]}
          </span>
        </div>
        <CardDescription>
          Cada mes pagas lo que tus empleados usaron en adelantos. Tienes{" "}
          {data.plazo_pago_dias} días después del cierre del mes para pagar
          {data.dias_gracia_pago > 0
            ? ` y ${data.dias_gracia_pago} días de gracia adicionales`
            : ""}
          . Mientras estés al día, el cupo de tus empleados se renueva
          automáticamente cada mes.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {data.adelantos_suspendidos ? (
          <Alert className="border-red-300 bg-red-50 text-red-900">
            <PauseCircle className="h-4 w-4 text-red-600" />
            <AlertTitle>Adelantos pausados para tus empleados</AlertTitle>
            <AlertDescription>
              Tienes {formatCOP(Number(data.monto_vencido))} vencidos (
              {data.dias_mora} día(s) de mora desde{" "}
              {data.periodo_impago_mas_antiguo
                ? fmtPeriodo(data.periodo_impago_mas_antiguo)
                : "el periodo pendiente"}
              ). Tus empleados no pueden pedir adelantos nuevos ni se renueva su
              cupo hasta que se registre el pago.
            </AlertDescription>
          </Alert>
        ) : !data.liberacion_permitida ? (
          <Alert className="border-red-300 bg-red-50 text-red-900">
            <AlertTriangle className="h-4 w-4 text-red-600" />
            <AlertTitle>
              El cupo de tus empleados no se está renovando
            </AlertTitle>
            <AlertDescription>
              Tienes {formatCOP(Number(data.monto_vencido))} vencidos. Registra
              el pago para renovar el cupo.
            </AlertDescription>
          </Alert>
        ) : data.alertas.length > 0 ? (
          <Alert className="border-amber-300 bg-amber-50 text-amber-900">
            <BellRing className="h-4 w-4 text-amber-600" />
            <AlertTitle>Pagos próximos o vencidos</AlertTitle>
            <AlertDescription>
              {data.alertas
                .map((a) =>
                  a.tipo === "por_vencer"
                    ? `${nombreAlerta(a)}: ${formatCOP(Number(a.monto_pendiente))} vence el ${fmtFecha(a.fecha_vencimiento)}`
                    : `${nombreAlerta(a)}: ${formatCOP(Number(a.monto_pendiente))} vencido; paga antes del ${fmtFecha(a.fecha_limite_gracia)}`,
                )
                .join(" · ")}
            </AlertDescription>
          </Alert>
        ) : (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            <CheckCircle2 className="size-4" />
            Estás al día. Próxima renovación de cupo:{" "}
            {fmtFecha(data.proxima_liberacion)}.
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Dato
            label="Por pagar"
            value={formatCOP(Number(data.monto_por_cobrar))}
            hint="Meses cerrados sin pagar"
          />
          <Dato
            label="Vencido"
            value={formatCOP(Number(data.monto_vencido))}
            hint={
              data.vencimiento_impago_mas_antiguo
                ? `Vencía el ${fmtFecha(data.vencimiento_impago_mas_antiguo)}`
                : "Sin pagos vencidos"
            }
            tone={Number(data.monto_vencido) > 0 ? "bad" : undefined}
          />
          <Dato
            label="Mes en curso"
            value={formatCOP(Number(enCurso?.total ?? 0))}
            hint={
              enCurso
                ? `Vence el ${fmtFecha(enCurso.fecha_vencimiento)}`
                : "Sin adelantos este mes"
            }
          />
          <Dato
            label="Puntualidad"
            value={
              comp.periodos_pagados
                ? `${comp.a_tiempo}/${comp.periodos_pagados} a tiempo`
                : "—"
            }
            hint={`Último pago: ${fmtFecha(data.ultimo_pago_en)}`}
          />
        </div>

        {data.limite_credito && (
          <p className="text-xs text-muted-foreground">
            Cupo de crédito: {formatCOP(Number(data.deuda_total))} usados
            de {formatCOP(Number(data.limite_credito))}
            {data.credito_disponible !== null &&
              ` (disponible ${formatCOP(Number(data.credito_disponible))})`}
            .
          </p>
        )}
        {Number(data.saldo_pendiente) > 0 && (
          <Alert className="border-amber-300 bg-amber-50 text-amber-900">
            <Wallet className="h-4 w-4 text-amber-600" />
            <AlertTitle>
              Saldo pendiente: {formatCOP(Number(data.saldo_pendiente))}
            </AlertTitle>
            <AlertDescription>
              Algún pago fue menor a lo cobrado. Este saldo se suma a tu próximo
              pago mensual; si no lo pagas a tiempo, se pausan los adelantos de
              tus empleados.
            </AlertDescription>
          </Alert>
        )}
        {Number(data.saldo_a_favor) > 0 && (
          <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
            Tienes {formatCOP(Number(data.saldo_a_favor))} a favor: se
            descuentan de tu próximo pago mensual.
          </p>
        )}
        {data.cobro_desde && (
          <p className="text-xs text-muted-foreground">
            El control de pagos con ZÜPA inicia en{" "}
            {fmtPeriodo(data.cobro_desde.slice(0, 7))}: los meses anteriores se
            consideran saldados.
          </p>
        )}

        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full min-w-[40rem] text-sm">
            <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-3 py-2 text-left">Periodo</th>
                <th className="px-3 py-2 text-left">Estado</th>
                <th className="px-3 py-2 text-right">Valor</th>
                <th className="px-3 py-2 text-left">Vence</th>
                <th className="px-3 py-2 text-left">Pagaste</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {periodos.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-3 py-6 text-center text-muted-foreground"
                  >
                    Aún no tienes meses cerrados por pagar.
                  </td>
                </tr>
              ) : (
                periodos.map((p) => <FilaPeriodo key={p.periodo} p={p} />)
              )}
            </tbody>
          </table>
        </div>

        {(data.movimientos_saldo ?? []).length > 0 && (
          <div className="space-y-2">
            <h3 className="text-sm font-semibold">Movimientos de saldo</h3>
            <ul className="divide-y divide-border rounded-xl border border-border text-sm">
              {data.movimientos_saldo.map((m) => {
                const monto = Number(m.monto);
                return (
                  <li
                    key={m.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
                  >
                    <div>
                      <div className="font-medium">
                        {m.etiqueta}
                        {m.periodo ? ` · ${fmtPeriodo(m.periodo)}` : ""}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {fmtFecha(m.fecha)}
                        {m.referencia ? ` · Ref. ${m.referencia}` : ""}
                      </div>
                    </div>
                    <div className="text-right">
                      <div
                        className={cn(
                          "font-semibold tabular-nums",
                          monto > 0 ? "text-amber-700" : "text-emerald-700",
                        )}
                      >
                        {monto > 0 ? "+" : "−"}
                        {formatCOP(Math.abs(monto))}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Saldo: {formatCOP(Number(m.saldo_resultante))}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function FilaPeriodo({ p }: { p: PeriodoCobroEmpresaDTO }) {
  const pagado = p.estado === "pagado" || p.estado === "pagado_tarde";
  return (
    <tr className="align-top">
      <td className="px-3 py-2.5">
        <div className="font-medium capitalize">{fmtPeriodo(p.periodo)}</div>
        <div className="text-xs text-muted-foreground">
          {p.cuotas} cuota(s) · {p.empleados} empleado(s)
        </div>
      </td>
      <td className="px-3 py-2.5">
        <span
          className={cn(
            "inline-block rounded-full border px-2 py-0.5 text-xs font-semibold",
            PERIODO_CLASS[p.estado],
          )}
        >
          {PERIODO_LABEL[p.estado]}
        </span>
        {p.estado === "por_vencer" && p.dias_para_vencer !== null && (
          <div className="mt-1 text-xs text-muted-foreground">
            Faltan {p.dias_para_vencer} día(s)
          </div>
        )}
        {(p.estado === "en_gracia" || p.estado === "en_mora") && (
          <div className="mt-1 text-xs text-red-600">
            {p.dias_mora} día(s) de mora
          </div>
        )}
      </td>
      <td className="px-3 py-2.5 text-right tabular-nums">
        <div className="font-medium">{formatCOP(Number(p.total))}</div>
        <div className="text-xs text-muted-foreground">
          {formatCOP(Number(p.capital))} + {formatCOP(Number(p.comision))}{" "}
          comisión
        </div>
        {!pagado && Number(p.monto_pagado) > 0 && (
          <div className="text-xs text-amber-700">
            Pendiente {formatCOP(Number(p.pendiente))}
          </div>
        )}
      </td>
      <td className="px-3 py-2.5">{fmtFecha(p.fecha_vencimiento)}</td>
      <td className="px-3 py-2.5">
        {p.pagos.length === 0 ? (
          <span className="text-muted-foreground">—</span>
        ) : (
          p.pagos.map((pago) => (
            <div key={pago.id}>
              {fmtFecha(pago.pago_fecha)}
              {pago.monto_recibido &&
                ` · ${formatCOP(Number(pago.monto_recibido))}`}
              {pago.referencia && (
                <span className="text-xs text-muted-foreground">
                  {" "}
                  · Ref. {pago.referencia}
                </span>
              )}
            </div>
          ))
        )}
        {pagado && (
          <div
            className={cn(
              "text-xs",
              p.estado === "pagado" ? "text-emerald-700" : "text-amber-700",
            )}
          >
            {fmtDiasVsVencimiento(p.dias_pago_vs_vencimiento)}
          </div>
        )}
      </td>
    </tr>
  );
}

function Dato({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "bad";
}) {
  return (
    <div className="rounded-xl border border-border px-3 py-2">
      <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
        {label}
      </div>
      <div
        className={cn(
          "text-base font-semibold tabular-nums",
          tone === "bad" && "text-red-600",
        )}
      >
        {value}
      </div>
      {hint && <div className="text-xs text-muted-foreground">{hint}</div>}
    </div>
  );
}
