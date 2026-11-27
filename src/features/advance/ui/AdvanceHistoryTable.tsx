import { AlertCircle, CheckCircle2, FileText } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { AnimatedCurrency } from "@/components/ui/animated-number";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { ROUTES } from "@/shared/config/routes";
import { formatDateTime } from "@/shared/lib/dates";
import type { AdvanceHistoryRecord } from "@/shared/config/advanceHistory";
import {
  ADVANCE_HISTORY_STATUS_BADGE_CLASS,
  ADVANCE_HISTORY_STATUS_LABEL,
} from "@/shared/config/advanceHistory";
import {
  formatAdvanceRequestDate,
  getPayrollPeriodLabel,
} from "@/shared/utils/payrollPeriod";
import { formatAdvanceInstallmentsLabel } from "@/features/advance/utils/enrichAdvanceHistoryRecords";

type AdvanceHistoryTableProps = {
  records: AdvanceHistoryRecord[];
  onViewReceipt: (record: AdvanceHistoryRecord) => void;
  onViewEvidence?: (record: AdvanceHistoryRecord) => void;
  onCancel?: (record: AdvanceHistoryRecord) => void;
  cancellingId?: string | null;
  hasActiveFilters?: boolean;
};

const TABLE_HEAD_CLASS =
  "h-11 whitespace-nowrap bg-primary/[0.04] px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground first:rounded-tl-xl last:rounded-tr-xl";

const TABLE_CELL_CLASS = "px-3 py-3.5 align-middle";

function TableLink({
  children,
  onClick,
  disabled = false,
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  if (disabled) {
    return (
      <span className="text-sm text-muted-foreground/60">{children}</span>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className="text-sm font-medium text-primary transition-colors hover:text-primary/80 hover:underline"
    >
      {children}
    </button>
  );
}

function DateCell({ record }: { record: AdvanceHistoryRecord }) {
  return (
    <div className="min-w-[8.5rem]">
      <p
        className="whitespace-nowrap font-medium text-foreground"
        title="Fecha y hora de la solicitud"
      >
        {formatDateTime(record.requestedAt)}
      </p>
      <p className="mt-0.5 text-xs capitalize text-muted-foreground">
        {record.periodLabel || getPayrollPeriodLabel(record.requestedAt)}
      </p>
    </div>
  );
}

function BankingCell({ record }: { record: AdvanceHistoryRecord }) {
  return (
    <div className="min-w-[9rem] max-w-[11rem]">
      <p className="truncate font-medium text-foreground">{record.bankName}</p>
      <p className="mt-0.5 text-xs text-muted-foreground">
        {record.accountTypeLabel}
      </p>
      <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
        {record.accountNumber}
      </p>
    </div>
  );
}

function TransactionCostCell({ record }: { record: AdvanceHistoryRecord }) {
  if (record.transactionFeeAmount === 0) {
    return (
      <div className="text-right">
        <p className="font-semibold text-emerald-600">Gratis</p>
        <p className="mt-0.5 text-[10px] text-muted-foreground">
          Primer adelanto
        </p>
      </div>
    );
  }

  return (
    <div className="text-right">
      <AnimatedCurrency
        value={record.transactionFeeAmount}
        className="font-semibold tabular-nums text-foreground"
        duration={450}
      />
    </div>
  );
}

function hasRejectionNotice(record: AdvanceHistoryRecord): boolean {
  return record.status === "no_aprobado" && Boolean(record.rejectionReason?.trim());
}

function StatusCell({ record }: { record: AdvanceHistoryRecord }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "whitespace-nowrap font-medium",
        ADVANCE_HISTORY_STATUS_BADGE_CLASS[record.status],
      )}
    >
      {ADVANCE_HISTORY_STATUS_LABEL[record.status]}
    </Badge>
  );
}

/**
 * Explicación de un rechazo, unida a la fila que explica: el motivo completo,
 * la buena noticia (el valor volvió al cupo) y los pasos para resolverlo.
 */
function RejectionNotice({
  reason,
  amount,
}: {
  reason: string;
  amount: number;
}) {
  const steps = [
    "Revisa tu documento, banco, tipo y número de cuenta.",
    "Si algún dato está mal, repórtalo para que lo corrijan.",
    "Cuando esté corregido, vuelve a solicitar tu adelanto.",
  ];

  return (
    <section
      aria-label="Por qué no se aprobó este adelanto"
      className="overflow-hidden rounded-2xl border border-rose-200/80 bg-rose-50/80 dark:border-rose-500/20 dark:bg-rose-950/20"
    >
      <div className="grid gap-5 p-4 sm:p-5 md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] md:gap-8">
        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300">
              <AlertCircle className="h-4 w-4" aria-hidden />
            </span>
            <h3 className="font-display text-[15px] font-semibold text-foreground">
              Este adelanto no se aprobó
            </h3>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[hsl(var(--brand-lime)/0.28)] px-2.5 py-0.5 text-xs font-medium text-foreground ring-1 ring-inset ring-[hsl(var(--brand-lime)/0.75)]">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
              <AnimatedCurrency value={amount} className="inline" duration={0} />{" "}
              volvió a tu cupo
            </span>
          </div>
          <blockquote className="relative rounded-xl bg-white/80 px-4 py-3 text-[15px] leading-relaxed text-foreground shadow-[inset_0_0_0_1px_hsl(var(--border))] dark:bg-background/40">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">
              Motivo
            </span>
            <p className="max-w-prose whitespace-pre-line break-words">{reason}</p>
          </blockquote>
        </div>

        <div className="min-w-0 space-y-3 md:border-l md:border-rose-200/80 md:pl-8 dark:md:border-rose-500/20">
          <p className="text-sm font-semibold text-foreground">Qué puedes hacer</p>
          <ol className="space-y-2.5">
            {steps.map((step, i) => (
              <li key={step} className="flex gap-2.5 text-sm leading-snug text-foreground/85">
                <span className="mt-px flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-semibold tabular-nums text-primary-foreground">
                  {i + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
          <Link
            to={ROUTES.employee.soportes}
            className="inline-flex h-9 items-center rounded-lg bg-primary px-3.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            Reportar un dato incorrecto
          </Link>
        </div>
      </div>
    </section>
  );
}

export type AdvanceAmortizationInfo = {
  totalInstallments: number;
  cuotasPagadas: number;
  cuotasPendientes: number;
  montoDescontado: number;
  montoPendiente: number;
  percent: number;
  isFullyPaid: boolean;
  isPartiallyPaid: boolean;
};

export function calculateAdvanceAmortization(
  record: AdvanceHistoryRecord,
): AdvanceAmortizationInfo {
  const totalInstallments = Math.max(1, record.installments || 1);
  const valorPorCuota = Math.round(record.amount / totalInstallments);

  let cuotasPagadas = 0;
  let cuotasPendientes = totalInstallments;
  let montoDescontado = 0;
  let montoPendiente = record.amount;

  if (record.cuotasPagadas !== undefined && record.cuotasPagadas !== null) {
    cuotasPagadas = Math.min(
      totalInstallments,
      Math.max(0, record.cuotasPagadas),
    );
    cuotasPendientes = Math.max(0, totalInstallments - cuotasPagadas);
    montoDescontado =
      record.montoDescontado !== undefined
        ? record.montoDescontado
        : valorPorCuota * cuotasPagadas;
    montoPendiente =
      record.montoPendiente !== undefined
        ? record.montoPendiente
        : Math.max(0, record.amount - montoDescontado);
  } else if (
    record.montoDescontado !== undefined &&
    record.montoDescontado !== null
  ) {
    montoDescontado = record.montoDescontado;
    cuotasPagadas = Math.min(
      totalInstallments,
      Math.round((montoDescontado / (record.amount || 1)) * totalInstallments),
    );
    cuotasPendientes = Math.max(0, totalInstallments - cuotasPagadas);
    montoPendiente =
      record.montoPendiente !== undefined
        ? record.montoPendiente
        : Math.max(0, record.amount - montoDescontado);
  } else if (record.estadoApi === "pagado" || record.status === "pagado") {
    if (totalInstallments === 1) {
      cuotasPagadas = 1;
      cuotasPendientes = 0;
      montoDescontado = record.amount;
      montoPendiente = 0;
    } else {
      cuotasPagadas = 1;
      cuotasPendientes = Math.max(0, totalInstallments - 1);
      montoDescontado = valorPorCuota;
      montoPendiente = Math.max(0, record.amount - valorPorCuota);
    }
  } else {
    cuotasPagadas = 0;
    cuotasPendientes = totalInstallments;
    montoDescontado = 0;
    montoPendiente = record.amount;
  }

  const isFullyPaid =
    cuotasPagadas >= totalInstallments && totalInstallments > 0;
  const isPartiallyPaid =
    cuotasPagadas > 0 && cuotasPagadas < totalInstallments;
  const percent =
    totalInstallments > 0
      ? Math.round((cuotasPagadas / totalInstallments) * 100)
      : 0;

  return {
    totalInstallments,
    cuotasPagadas,
    cuotasPendientes,
    montoDescontado,
    montoPendiente,
    percent,
    isFullyPaid,
    isPartiallyPaid,
  };
}

function PayrollDeductionCell({ record }: { record: AdvanceHistoryRecord }) {
  if (record.status === "no_aprobado" || record.estadoApi === "rechazado") {
    return <span className="text-sm text-muted-foreground/60">—</span>;
  }

  const {
    totalInstallments,
    cuotasPagadas,
    montoDescontado,
    montoPendiente,
    percent,
    isFullyPaid,
    isPartiallyPaid,
  } = calculateAdvanceAmortization(record);

  if (isFullyPaid) {
    return (
      <div className="min-w-[8.5rem] space-y-0.5">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="h-3.5 w-3.5" />
          <span>Saldado 100%</span>
        </div>
        <p className="text-xs text-muted-foreground">
          Descontado:{" "}
          <AnimatedCurrency
            value={record.amount}
            className="inline font-medium text-foreground"
          />
        </p>
      </div>
    );
  }

  if (isPartiallyPaid) {
    return (
      <div className="min-w-[9.5rem] space-y-1">
        <div className="flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
          <span>Saldado al {percent}%</span>
          <span className="text-[10px] text-muted-foreground">
            ({cuotasPagadas}/{totalInstallments}{" "}
            {totalInstallments === 1 ? "cuota" : "cuotas"})
          </span>
        </div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">Descontado:</span>
          <span className="font-semibold text-emerald-600 dark:text-emerald-400">
            <AnimatedCurrency value={montoDescontado} className="inline" />
          </span>
        </div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">Pendiente:</span>
          <span className="font-semibold text-amber-600 dark:text-amber-400">
            <AnimatedCurrency value={montoPendiente} className="inline" />
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-w-[9.5rem] space-y-1">
      <div className="text-[11px] font-medium text-muted-foreground">
        Pendiente ({totalInstallments}{" "}
        {totalInstallments === 1 ? "cuota" : "cuotas"})
      </div>
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">Descontado:</span>
        <span className="font-medium text-muted-foreground">$0</span>
      </div>
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">Pendiente:</span>
        <span className="font-semibold text-amber-600 dark:text-amber-400">
          <AnimatedCurrency
            value={montoPendiente || record.amount}
            className="inline"
          />
        </span>
      </div>
    </div>
  );
}

function EvidenceAction({
  record,
  onViewEvidence,
}: {
  record: AdvanceHistoryRecord;
  onViewEvidence?: (record: AdvanceHistoryRecord) => void;
}) {
  return (
    <TableLink
      disabled={!record.paymentEvidenceUrl || !onViewEvidence}
      onClick={() => onViewEvidence?.(record)}
    >
      {record.paymentEvidenceUrl ? "Ver evidencia" : "No disponible"}
    </TableLink>
  );
}

function RowActions({
  record,
  onViewReceipt,
  onViewEvidence,
  onCancel,
  cancellingId,
}: {
  record: AdvanceHistoryRecord;
  onViewReceipt: (record: AdvanceHistoryRecord) => void;
  onViewEvidence?: (record: AdvanceHistoryRecord) => void;
  onCancel?: (record: AdvanceHistoryRecord) => void;
  cancellingId?: string | null;
}) {
  const isCancelling = cancellingId === record.id;
  const hasReceipt = record.status !== "no_aprobado" && record.receiptStatus;
  const hasEvidence = Boolean(record.paymentEvidenceUrl && onViewEvidence);
  const canCancel = Boolean(record.canCancel && onCancel);

  if (!hasReceipt && !hasEvidence && !canCancel) {
    return <span className="text-sm text-muted-foreground/60">—</span>;
  }

  return (
    <div className="flex flex-col items-end gap-1.5 whitespace-nowrap">
      {hasReceipt ? (
        <TableLink onClick={() => onViewReceipt(record)}>Ver recibo</TableLink>
      ) : null}
      {hasEvidence ? (
        <TableLink onClick={() => onViewEvidence?.(record)}>
          Ver evidencia
        </TableLink>
      ) : null}
      {canCancel && onCancel ? (
        <button
          type="button"
          onClick={() => onCancel(record)}
          disabled={isCancelling}
          className="text-xs font-medium text-destructive transition-colors hover:text-destructive/80 disabled:opacity-50"
        >
          {isCancelling ? "Cancelando..." : "Cancelar"}
        </button>
      ) : null}
    </div>
  );
}

export function AdvanceHistoryTable({
  records,
  onViewReceipt,
  onViewEvidence,
  onCancel,
  cancellingId = null,
  hasActiveFilters = false,
}: AdvanceHistoryTableProps) {
  if (records.length === 0) {
    return (
      <div className="glass-card glow-border rounded-2xl p-10 text-center">
        <FileText className="mx-auto mb-3 h-10 w-10 text-muted-foreground/50" />
        <p className="font-medium text-foreground">
          {hasActiveFilters
            ? "No hay adelantos con estos filtros"
            : "Sin adelantos registrados"}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          {hasActiveFilters
            ? "Prueba otro estado o ajusta el rango de fechas."
            : "Cuando solicites un adelanto, aparecerá aquí con su recibo."}
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="glass-card glow-border hidden overflow-hidden rounded-2xl lg:block">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-none hover:bg-transparent">
                <TableHead className={TABLE_HEAD_CLASS}>Fecha de solicitud</TableHead>
                <TableHead className={cn(TABLE_HEAD_CLASS, "text-right")}>
                  Monto
                </TableHead>
                <TableHead className={TABLE_HEAD_CLASS}>Cuenta destino</TableHead>
                <TableHead className={cn(TABLE_HEAD_CLASS, "text-right")}>
                  Comisión
                </TableHead>
                <TableHead className={TABLE_HEAD_CLASS}>Estado</TableHead>
                <TableHead className={TABLE_HEAD_CLASS}>Descuentos nómina</TableHead>
                <TableHead className={cn(TABLE_HEAD_CLASS, "text-right")}>
                  Acciones
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {records.map((record, index) => (
                <Fragment key={record.id}>
                <TableRow
                  className={cn(
                    "border-primary/5 transition-colors hover:bg-primary/[0.03]",
                    index % 2 === 1 && "bg-primary/[0.015]",
                    hasRejectionNotice(record) && "border-b-0",
                  )}
                >
                  <TableCell className={TABLE_CELL_CLASS}>
                    <DateCell record={record} />
                  </TableCell>
                  <TableCell className={cn(TABLE_CELL_CLASS, "text-right")}>
                    <div className="space-y-0.5 whitespace-nowrap">
                      <AnimatedCurrency
                        value={record.netAmount}
                        className="font-display text-base font-bold tabular-nums text-primary"
                        duration={500}
                      />
                      <p className="text-xs text-muted-foreground">
                        {formatAdvanceInstallmentsLabel(record.installments)}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell className={TABLE_CELL_CLASS}>
                    <BankingCell record={record} />
                  </TableCell>
                  <TableCell className={TABLE_CELL_CLASS}>
                    <TransactionCostCell record={record} />
                  </TableCell>
                  <TableCell className={TABLE_CELL_CLASS}>
                    <StatusCell record={record} />
                  </TableCell>
                  <TableCell className={TABLE_CELL_CLASS}>
                    <PayrollDeductionCell record={record} />
                  </TableCell>
                  <TableCell className={cn(TABLE_CELL_CLASS, "text-right")}>
                    <RowActions
                      record={record}
                      onViewReceipt={onViewReceipt}
                      onViewEvidence={onViewEvidence}
                      onCancel={onCancel}
                      cancellingId={cancellingId}
                    />
                  </TableCell>
                </TableRow>
                {hasRejectionNotice(record) ? (
                  <TableRow
                    className={cn(
                      "border-primary/5 hover:bg-transparent",
                      index % 2 === 1 && "bg-primary/[0.015]",
                    )}
                  >
                    <TableCell colSpan={7} className="px-3 pb-4 pt-0">
                      <RejectionNotice
                reason={record.rejectionReason ?? ""}
                amount={record.amount}
              />
                    </TableCell>
                  </TableRow>
                ) : null}
                </Fragment>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      <div className="space-y-3 lg:hidden">
        {records.map((record) => (
          <div
            key={record.id}
            className="glass-card glow-border space-y-4 rounded-2xl p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <DateCell record={record} />
              <Badge
                variant="outline"
                className={ADVANCE_HISTORY_STATUS_BADGE_CLASS[record.status]}
              >
                {ADVANCE_HISTORY_STATUS_LABEL[record.status]}
              </Badge>
            </div>

            {hasRejectionNotice(record) ? (
              <RejectionNotice
                reason={record.rejectionReason ?? ""}
                amount={record.amount}
              />
            ) : null}

            <div className="grid grid-cols-2 gap-3 rounded-xl border border-primary/10 bg-primary/[0.02] p-3">
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  Monto solicitado
                </p>
                <AnimatedCurrency
                  value={record.amount}
                  className="mt-1 font-display text-lg font-bold text-foreground"
                  duration={500}
                />
              </div>
              <div className="text-right">
                <p className="text-xs font-medium text-muted-foreground">
                  Monto recibido
                </p>
                <AnimatedCurrency
                  value={record.netAmount}
                  className="mt-1 font-display text-lg font-bold text-primary"
                  duration={500}
                />
                <p className="mt-1 text-[10px] text-muted-foreground">
                  Completo
                </p>
              </div>
            </div>

            {record.status !== "no_aprobado" && (() => {
              const {
                totalInstallments,
                cuotasPagadas,
                montoDescontado,
                montoPendiente,
                percent,
                isFullyPaid,
                isPartiallyPaid,
              } = calculateAdvanceAmortization(record);

              return (
                <div className="rounded-xl border border-primary/10 bg-primary/[0.02] p-3 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium text-muted-foreground">
                      Descuentos por nómina
                    </p>
                    {isFullyPaid ? (
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                        Saldado 100%
                      </span>
                    ) : isPartiallyPaid ? (
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                        Saldado al {percent}%
                      </span>
                    ) : (
                      <span className="text-muted-foreground">
                        Pendiente
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Descontado:</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">
                      <AnimatedCurrency
                        value={montoDescontado}
                        className="inline"
                      />
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">
                      Pendiente por descontar:
                    </span>
                    <span className="font-bold text-amber-600 dark:text-amber-400">
                      <AnimatedCurrency
                        value={montoPendiente}
                        className="inline"
                      />
                    </span>
                  </div>
                  {totalInstallments > 1 && (
                    <p className="text-[10px] text-muted-foreground">
                      {cuotasPagadas} de {totalInstallments} cuotas pagadas
                    </p>
                  )}
                </div>
              );
            })()}

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs text-muted-foreground">Cuotas</p>
                <p className="font-medium text-foreground">
                  {formatAdvanceInstallmentsLabel(record.installments)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-muted-foreground">Comisión</p>
                {record.transactionFeeAmount === 0 ? (
                  <p className="font-semibold text-emerald-600">Gratis</p>
                ) : (
                  <AnimatedCurrency
                    value={record.transactionFeeAmount}
                    className="font-semibold text-foreground"
                    duration={450}
                  />
                )}
                <p className="mt-1 text-[10px] text-muted-foreground">
                  {record.transactionFeeAmount === 0
                    ? "Primer adelanto"
                    : "Se descuenta por nómina"}
                </p>
              </div>
              <div className="col-span-2 rounded-lg border border-primary/10 bg-background/60 px-3 py-2">
                <p className="text-xs text-muted-foreground">Cuenta destino</p>
                <p className="font-medium text-foreground">{record.bankName}</p>
                <p className="text-xs text-muted-foreground">
                  {record.accountTypeLabel} · {record.accountNumber}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-primary/10 pt-3">
              <EvidenceAction
                record={record}
                onViewEvidence={onViewEvidence}
              />
              <RowActions
                record={record}
                onViewReceipt={onViewReceipt}
                onCancel={onCancel}
                cancellingId={cancellingId}
              />
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
