import { useMemo, useRef, type ReactNode } from "react";
import { APP_NAME } from "@/shared/config/brand";
import { ZupaLogo } from "@/components/brand/ZupaLogo";
import { Download, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AnimatedCurrency } from "@/components/ui/animated-number";
import { useProfileView } from "@/features/auth";
import { useEmpleadoMe } from "@/features/advance/model/useEmpleadoMe";
import { useAdelantoConfig } from "@/features/advance/model/useAdelantoConfig";
import {
  calculateAdvanceTransactionFee,
  DEFAULT_TARIFA_FIJA_POR_CUOTA,
  formatAdvanceTransactionFeeLabel,
} from "@/shared/config/advanceFees";
import {
  resolveEmpleadoAccountNumber,
  resolveEmpleadoAccountTypeLabel,
  resolveEmpleadoBankName,
  resolveEmpleadoCompanyName,
} from "@/features/advance/utils/empleadoBankingDisplay";
import { amountInWordsSpanish } from "@/shared/utils/amountInWords";
import { formatCOP } from "@/shared/lib/currency";
import {
  buildAdvanceReceiptFolio,
  getPayrollPeriodLabel,
  toSafeDate,
} from "@/shared/utils/payrollPeriod";
import { cn } from "@/lib/utils";
import {
  formatCutoffDate,
  getDisbursementCutoff,
} from "@/shared/config/disbursementSchedule";
import { ADVANCE_RECEIPT_STATUS_CONFIG } from "@/shared/config/advanceStatusStyles";
import type { AdvanceReceiptStatus } from "@/shared/config/advanceHistory.types";

export type { AdvanceReceiptStatus } from "@/shared/config/advanceHistory.types";

function formatReceiptDate(date?: Date | string | number | null): string {
  const safe = toSafeDate(date) ?? new Date();
  return safe.toLocaleString("es-CO", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDisbursementDate(date?: Date | string | number | null): string {
  const safe = toSafeDate(date) ?? new Date();
  return safe.toLocaleDateString("es-CO", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

type AdvanceReceiptProps = {
  amount: number;
  status?: AdvanceReceiptStatus;
  /** Comisión total (todas las cuotas). Preferir valor del backend. */
  transactionFeeAmount?: number;
  /** Tarifa fija por cuota (configuración / snapshot). Define el texto de la comisión. */
  tarifaFijaPorCuota?: number;
  /** Número de cuotas; ayuda a inferir tarifa si solo hay comisión total. */
  installments?: number;
  paymentMethod?: string;
  issuedAt?: Date;
  /** Fecha real de la transferencia; solo si ya se pagó. */
  paidAt?: string | null;
  folio?: string;
  onBack?: () => void;
  backLabel?: string;
  className?: string;
};

export function AdvanceReceipt({
  amount,
  status = "en_curso",
  transactionFeeAmount,
  tarifaFijaPorCuota: tarifaFijaPorCuotaProp,
  installments = 1,
  paymentMethod = "Transferencia bancaria",
  issuedAt: issuedAtProp,
  paidAt,
  folio: folioProp,
  onBack,
  backLabel = "Volver a solicitar adelanto",
  className,
}: AdvanceReceiptProps) {
  const receiptRef = useRef<HTMLDivElement>(null);
  const profile = useProfileView();
  const { data: empleadoMe } = useEmpleadoMe();
  const { data: adelantoConfig, primeraCuotaGratisDisponible } =
    useAdelantoConfig();
  const bankName = resolveEmpleadoBankName(empleadoMe, profile);
  const accountTypeLabel = resolveEmpleadoAccountTypeLabel(empleadoMe, profile);
  const accountNumber = resolveEmpleadoAccountNumber(empleadoMe, profile);
  const companyName = resolveEmpleadoCompanyName(empleadoMe, profile);
  const employeeNumber =
    empleadoMe?.empleado_id?.trim() || profile?.employeeNumber?.trim() || "—";

  const issuedAt = useMemo(
    () => issuedAtProp ?? new Date(),
    [issuedAtProp],
  );

  const folio = useMemo(
    () => folioProp ?? buildAdvanceReceiptFolio(issuedAt),
    [folioProp, issuedAt],
  );

  const resolvedTarifaFijaPorCuota = useMemo(() => {
    if (
      typeof tarifaFijaPorCuotaProp === "number" &&
      tarifaFijaPorCuotaProp > 0
    ) {
      return Math.round(tarifaFijaPorCuotaProp);
    }

    if (
      typeof transactionFeeAmount === "number" &&
      transactionFeeAmount > 0 &&
      installments > 0
    ) {
      return Math.round(transactionFeeAmount / installments);
    }

    if (adelantoConfig?.tarifaFijaPorCuota) {
      return adelantoConfig.tarifaFijaPorCuota;
    }

    return DEFAULT_TARIFA_FIJA_POR_CUOTA;
  }, [
    tarifaFijaPorCuotaProp,
    transactionFeeAmount,
    installments,
    adelantoConfig?.tarifaFijaPorCuota,
  ]);

  const transactionFee = useMemo(
    () =>
      transactionFeeAmount ??
      calculateAdvanceTransactionFee(
        amount,
        installments,
        resolvedTarifaFijaPorCuota,
        {
          primeraCuotaGratis:
            transactionFeeAmount == null && primeraCuotaGratisDisponible,
        },
      ),
    [
      transactionFeeAmount,
      amount,
      installments,
      resolvedTarifaFijaPorCuota,
      primeraCuotaGratisDisponible,
    ],
  );
  const totalToRepay = useMemo(
    () => amount + transactionFee,
    [amount, transactionFee],
  );
  const totalToRepayWords = useMemo(
    () => amountInWordsSpanish(totalToRepay),
    [totalToRepay],
  );
  const amountWords = useMemo(
    () => amountInWordsSpanish(amount),
    [amount],
  );
  const periodLabel = useMemo(
    () => getPayrollPeriodLabel(issuedAt),
    [issuedAt],
  );
  const statusConfig = ADVANCE_RECEIPT_STATUS_CONFIG[status];
  const concept = `Adelanto de nómina correspondiente al periodo ${periodLabel}`;
  const isFirstCuotaGratisReceipt =
    transactionFee === 0 ||
    (primeraCuotaGratisDisponible &&
      transactionFee <
        resolvedTarifaFijaPorCuota * Math.max(1, installments));
  const transactionFeeConcept = formatAdvanceTransactionFeeLabel(
    resolvedTarifaFijaPorCuota,
    {
      primeraCuotaGratis: isFirstCuotaGratisReceipt,
      numeroCuotas: installments,
    },
  );
  const disbursementLabel =
    status === "transferido"
      ? paidAt
        ? formatDisbursementDate(paidAt)
        : "Transferido"
      : `${formatCutoffDate(getDisbursementCutoff(issuedAt))}${
          status === "en_curso" ? " (si se aprueba)" : ""
        }`;

  if (!profile) return null;

  return (
    <div className={cn("mx-auto w-full max-w-xl animate-fade-in", className)}>
      <div
        ref={receiptRef}
        id="advance-receipt"
        className="advance-receipt-invoice relative overflow-hidden bg-white text-foreground shadow-lg"
      >
        {/* Banda superior */}
        <div className="border-b-2 border-primary bg-gradient-primary px-6 py-4 text-primary-foreground">
          <div className="flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <ZupaLogo variant="mark" size="md" className="rounded-md ring-1 ring-brand-lime/40" />
              <div className="min-w-0">
                <p className="font-mono text-base font-bold leading-tight sm:text-lg">
                  {folio}
                </p>
                <p className="text-[11px] text-primary-foreground/80">
                  Plataforma de adelantos de nómina · {APP_NAME}
                </p>
              </div>
            </div>
            <span
              className={cn(
                "advance-receipt-status-badge inline-flex shrink-0 items-center rounded-md border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide",
                statusConfig.className,
              )}
            >
              {statusConfig.label}
            </span>
          </div>
        </div>

        <div className="px-6 py-5">
          {/* Título documento */}
          <div className="mb-5 border-b border-dashed border-border pb-4 text-center">
            <p className="text-[10px] font-semibold uppercase tracking-[0.35em] text-muted-foreground">
              Comprobante oficial
            </p>
            <h2 className="mt-1 font-display text-xl font-bold uppercase tracking-wide text-foreground sm:text-2xl">
              Recibo de adelanto
            </h2>
          </div>

          {/* Meta: folio y fecha */}
          <div className="mb-5 grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border bg-border text-sm">
            <MetaCell label="No. de recibo" value={folio} mono />
            <MetaCell
              label="Fecha de emisión"
              value={formatReceiptDate(issuedAt)}
            />
          </div>

          {/* Emisor / Beneficiario */}
          <div className="mb-5 grid gap-4 sm:grid-cols-2">
            <PartyBlock title="Empresa emisora">
              <PartyLine label="Razón social" value={profile.company} />
              <PartyLine label="Producto" value="Adelanto de nómina" />
            </PartyBlock>
            <PartyBlock title="Beneficiario">
              <PartyLine label="Nombre" value={profile.fullName} />
              <PartyLine
                label="Identificación"
                value={profile.documentNumber ?? "—"}
              />
              <PartyLine label="Banco" value={bankName} />
              <PartyLine label="Tipo de cuenta" value={accountTypeLabel} />
              <PartyLine
                label="No. cuenta"
                value={accountNumber}
                mono
              />
              <PartyLine label="Empresa" value={companyName} />
              <PartyLine
                label="No. empleado"
                value={employeeNumber}
                mono
              />
            </PartyBlock>
          </div>

          {/* Tabla de conceptos y liquidación (Resuelve hallazgo QA RB-05) */}
          <div className="mb-5 overflow-hidden rounded-md border border-border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-secondary/70">
                  <th className="px-4 py-2.5 text-left text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    1. Liquidación del Desembolso
                  </th>
                  <th className="px-4 py-2.5 text-right text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Valor
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-dashed border-border/80">
                  <td className="px-4 py-3 align-top leading-snug text-foreground">
                    <p className="font-semibold text-foreground">{concept}</p>
                    <p className="text-xs text-muted-foreground">
                      Monto solicitado del adelanto
                    </p>
                  </td>
                  <td className="px-4 py-3 text-right align-top font-semibold tabular-nums text-foreground">
                    <AnimatedCurrency value={amount} duration={600} />
                  </td>
                </tr>
                <tr className="border-b border-dashed border-border/80">
                  <td className="px-4 py-2.5 align-top leading-snug text-muted-foreground">
                    <p className="text-xs font-medium">Deducciones previas al desembolso</p>
                    <p className="text-[11px] text-muted-foreground/80">
                      Sin retención inicial; la comisión no se deduce de la transferencia
                    </p>
                  </td>
                  <td className="px-4 py-2.5 text-right align-top font-medium text-xs text-muted-foreground tabular-nums">
                    $0
                  </td>
                </tr>
                <tr className="border-b-2 border-border bg-primary/[0.04]">
                  <td className="px-4 py-3 text-left">
                    <p className="text-xs font-bold uppercase tracking-wide text-primary">
                      Total transferido al empleado (Neto desembolsado)
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Abono 100% en cuenta bancaria del beneficiario
                    </p>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <AnimatedCurrency
                      value={amount}
                      className="font-display text-xl font-bold text-primary tabular-nums"
                      duration={700}
                    />
                  </td>
                </tr>

                {/* Sección 2: Plan de cobro por nómina */}
                <tr className="border-b border-border bg-secondary/70">
                  <th className="px-4 py-2.5 text-left text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    2. Plan de Cobro por Nómina (Total a Devolver)
                  </th>
                  <th className="px-4 py-2.5 text-right text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Valor a Descontar
                  </th>
                </tr>
                <tr className="border-b border-dashed border-border/80">
                  <td className="px-4 py-2.5 align-top leading-snug text-foreground">
                    <p className="text-xs font-medium">Capital del adelanto a devolver</p>
                    <p className="text-[11px] text-muted-foreground">
                      Amortización de capital financiado
                    </p>
                  </td>
                  <td className="px-4 py-2.5 text-right align-top font-medium text-xs tabular-nums text-foreground">
                    <AnimatedCurrency value={amount} duration={600} />
                  </td>
                </tr>
                <tr className="border-b border-dashed border-border/80">
                  <td className="px-4 py-2.5 align-top leading-snug text-foreground">
                    <p className="text-xs font-medium">{transactionFeeConcept}</p>
                    <p className="text-[11px] text-muted-foreground">
                      Forma de cobro: Deducible en nómina junto con la cuota (no reduce la transferencia)
                    </p>
                  </td>
                  <td className="px-4 py-2.5 text-right align-top font-medium text-xs tabular-nums text-[hsl(250_50%_32%)]">
                    {transactionFee === 0 ? (
                      <span className="font-semibold text-emerald-600">Gratis</span>
                    ) : (
                      <AnimatedCurrency
                        value={transactionFee}
                        className="inline font-semibold"
                        duration={600}
                      />
                    )}
                  </td>
                </tr>
                <tr className="bg-secondary/80">
                  <td className="px-4 py-3 text-left">
                    <p className="text-xs font-bold uppercase tracking-wide text-foreground">
                      Total a devolver por nómina
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {installments === 1
                        ? "Cobro en 1 cuota deducible en tu próximo pago de nómina"
                        : `Diferido en ${installments} cuotas de nómina (~${formatCOP(Math.round(totalToRepay / installments))} por cuota)`}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <AnimatedCurrency
                      value={totalToRepay}
                      className="font-display text-lg font-bold text-foreground tabular-nums"
                      duration={700}
                    />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="mb-5 rounded-md border border-primary/15 bg-primary/[0.03] px-4 py-3">
            <p className="text-xs leading-relaxed text-muted-foreground">
              <span className="font-semibold text-foreground">Aclaración de cobro y dispersión: </span>
              El empleado recibe el monto completo solicitado ({formatCOP(amount)}) directamente en su cuenta bancaria sin deducciones iniciales.
              {transactionFee === 0
                ? " Esta solicitud no genera cobro de comisión por concepto de promoción de primera cuota gratis; el total a devolver en nómina corresponde únicamente al capital del adelanto."
                : ` La comisión del servicio (${formatCOP(transactionFee)}) no se deduce de la transferencia bancaria inicial; se recauda de forma diferida mediante descuento de nómina a través de la empresa junto con el capital acordado.`}
            </p>
          </div>

          {/* Valor en letras */}
          <div className="mb-5 grid gap-2 sm:grid-cols-2">
            <div className="rounded-md border border-border bg-muted/30 px-4 py-3">
              <p className="mb-1 text-xs font-medium text-muted-foreground">
                Neto desembolsado en letras
              </p>
              <p className="text-xs leading-relaxed capitalize italic font-medium text-foreground">
                {amountWords}
              </p>
            </div>
            <div className="rounded-md border border-border bg-muted/30 px-4 py-3">
              <p className="mb-1 text-xs font-medium text-muted-foreground">
                Total a devolver en nómina
              </p>
              <p className="text-xs leading-relaxed capitalize italic font-medium text-foreground">
                {totalToRepayWords}
              </p>
            </div>
          </div>

          {/* Datos de pago */}
          <div className="grid gap-px overflow-hidden rounded-md border border-border bg-border text-sm sm:grid-cols-2">
            <MetaCell label="Vía de pago" value={paymentMethod} />
            <MetaCell
              label={
                status === "transferido" ? "Fecha de envío" : "Envío previsto"
              }
              value={disbursementLabel}
            />
          </div>
        </div>

        {/* Pie tipo ticket */}
        <div className="advance-receipt-perforation border-t border-dashed border-border bg-muted/20 px-6 py-4 text-center">
          <p className="text-[10px] leading-relaxed text-muted-foreground">
            Documento generado electrónicamente · Válido sin firma autógrafa
          </p>
          <p className="mt-1 font-mono text-[10px] text-muted-foreground/70">
            {folio} · {formatReceiptDate(issuedAt)}
          </p>
        </div>
      </div>

      <div className="advance-receipt-actions mt-6 flex flex-col gap-3 sm:flex-row">
        <Button
          type="button"
          variant="outline"
          className="h-11 flex-1 rounded-xl border-primary/20 font-medium hover:bg-primary/5"
          onClick={() => window.print()}
        >
          <Download className="h-4 w-4" />
          Descargar PDF
        </Button>
        <Button
          type="button"
          variant="outline"
          className="h-11 flex-1 rounded-xl border-primary/20 font-medium hover:bg-primary/5"
          onClick={() => window.print()}
        >
          <Printer className="h-4 w-4" />
          Imprimir comprobante
        </Button>
      </div>

      {onBack ? (
        <div className="mt-4 text-center">
          <button
            type="button"
            onClick={onBack}
            className="text-sm text-muted-foreground transition-colors hover:text-primary"
          >
            {backLabel}
          </button>
        </div>
      ) : null}
    </div>
  );
}

function MetaCell({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="bg-white px-4 py-3">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <p
        className={cn(
          "mt-0.5 text-sm font-medium text-foreground",
          mono && "font-mono text-xs",
        )}
      >
        {value}
      </p>
    </div>
  );
}

function PartyBlock({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-md border border-border">
      <p className="border-b border-border bg-secondary/50 px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-primary">
        {title}
      </p>
      <div className="space-y-2 px-3 py-3">{children}</div>
    </div>
  );
}

function PartyLine({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex justify-between gap-3 text-sm">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span
        className={cn(
          "text-right font-medium text-foreground",
          mono && "font-mono text-xs",
        )}
      >
        {value}
      </span>
    </div>
  );
}
