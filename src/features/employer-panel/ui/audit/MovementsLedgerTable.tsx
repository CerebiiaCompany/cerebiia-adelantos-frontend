import { useMemo, useState } from "react";
import {
  ArrowDownCircle,
  BookOpen,
  Calendar,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import type {
  EmployerAdvanceAuditStatus,
  EmployerMovementRecord,
} from "@/entities/employer-audit";
import { AdvancePaymentEvidenceDialog } from "@/features/advance/ui/AdvancePaymentEvidenceDialog";
import { formatCOP } from "@/shared/lib";
import { downloadBrandedExcelReport } from "@/shared/lib/excelReport";
import { cn } from "@/lib/utils";
import {
  DEFAULT_MOVEMENT_LEDGER_FILTERS,
  extractMonthKey,
  filterMovementLedgerRecords,
  formatPeriodOptionLabel,
  hasActiveMovementLedgerFilters,
  MOVEMENT_LEDGER_STATUS_FILTER_OPTIONS,
  type MovementLedgerFilters,
  type MovementLedgerStatusFilter,
} from "../../model/movementLedgerFilters";
import { useEmployerMovementsLedger } from "../../model/useEmployerAuditData";
import { EmployerPanelUnavailableNotice } from "../EmployerPanelUnavailableNotice";
import { AuditStatusBadge } from "./AuditStatusBadge";
import { ExportReportButton } from "./ExportReportButton";

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleString("es-CO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function getMovementStatusLabel(status: EmployerAdvanceAuditStatus): string {
  if (status === "procesado") return "Pagado";
  if (status === "en_curso") return "En curso";
  return "Rechazado";
}

function getMovementStatusTone(
  status: EmployerAdvanceAuditStatus,
): "success" | "warning" | "danger" {
  if (status === "procesado") return "success";
  if (status === "en_curso") return "warning";
  return "danger";
}

function TableSkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 5 }).map((_, index) => (
        <Skeleton key={index} className="h-12 w-full rounded-lg" />
      ))}
    </div>
  );
}

export function MovementsLedgerTable() {
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<MovementLedgerFilters>(
    DEFAULT_MOVEMENT_LEDGER_FILTERS,
  );
  const [evidenceRecord, setEvidenceRecord] =
    useState<EmployerMovementRecord | null>(null);
  const [reasonRecord, setReasonRecord] =
    useState<EmployerMovementRecord | null>(null);
  const { data, isLoading, isError } = useEmployerMovementsLedger();

  const periodOptions = useMemo(() => {
    const months = new Set<string>();
    const now = new Date();
    const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    months.add(currentMonthKey);

    (data ?? []).forEach((record) => {
      const monthKey = extractMonthKey(record.occurredAt);
      if (monthKey) months.add(monthKey);
    });

    return Array.from(months).sort((a, b) => b.localeCompare(a));
  }, [data]);

  const filtersActive = hasActiveMovementLedgerFilters(filters);

  const filteredRecords = useMemo(
    () => filterMovementLedgerRecords(data ?? [], search, filters),
    [data, search, filters],
  );

  const handleExport = async () => {
    if (!filteredRecords.length) {
      toast.info("No hay movimientos para exportar.");
      return;
    }

    try {
      await downloadBrandedExcelReport({
        filename: "historial-movimientos-cerebiia",
        sheetName: "Movimientos",
        brandDocument: "reporte",
        bannerDocument: "movimientos",
        headers: [
          "Código de transferencia",
          "Fecha y hora",
          "Tipo de movimiento",
          "Estado",
          "Cantidad de cuotas",
          "Evidencia",
          "Motivo",
          "Empleado",
          "Valor transferido al empleado",
        ],
        rows: filteredRecords.map((record) => [
          record.transferId,
          formatDateTime(record.occurredAt),
          record.type === "adelanto" ? "Adelanto" : "Cuota",
          getMovementStatusLabel(record.status),
          record.installments,
          record.paymentEvidenceUrl ?? "No disponible",
          record.status === "rechazado"
            ? (record.rejectionReason ?? "")
            : "—",
          record.employeeName,
          record.netDisbursedAmount,
        ]),
        currencyColumnIndexes: [8],
        columnWidths: [18, 22, 18, 12, 16, 28, 28, 28, 20],
      });
      toast.success("Reporte Excel exportado correctamente.");
    } catch {
      toast.error("No se pudo exportar el reporte Excel.");
    }
  };

  const [isFiltersOpen, setIsFiltersOpen] = useState(false);

  const emptyMessage =
    search.trim() || filtersActive
      ? "No hay movimientos que coincidan con tu búsqueda o filtros."
      : "Aún no hay movimientos registrados. Se generan automáticamente al solicitar un adelanto.";

  return (
    <>
      <div className="glass-card glow-border rounded-xl p-4 sm:p-5">
        <div className="mb-5 space-y-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative max-w-md flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Buscar por ID transferencia o empleado..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="h-11 rounded-xl border-border/80 bg-background/80 pl-10"
                disabled={isLoading}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
              {/* Botón de Filtros en Móvil */}
              <button
                type="button"
                onClick={() => setIsFiltersOpen((prev) => !prev)}
                className="inline-flex items-center gap-2 rounded-xl border border-border/80 bg-background/80 px-3.5 py-2 text-xs font-semibold text-foreground shadow-sm sm:hidden"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-primary" />
                <span>Filtros</span>
                {filtersActive && (
                  <span className="h-2 w-2 rounded-full bg-primary" aria-hidden />
                )}
                {isFiltersOpen ? (
                  <ChevronUp className="h-3.5 w-3.5 text-muted-foreground" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                )}
              </button>

              <ExportReportButton
                onClick={handleExport}
                disabled={isLoading || filteredRecords.length === 0}
              />
            </div>
          </div>

          <div
            className={cn(
              "grid gap-3 border-t border-border/60 pt-4 sm:grid-cols-2 lg:grid-cols-3",
              isFiltersOpen ? "grid" : "hidden sm:grid",
            )}
          >
            <div className="space-y-2">
              <Label htmlFor="movement-filter-status">Estado</Label>
              <Select
                value={filters.status}
                onValueChange={(value) =>
                  setFilters((current) => ({
                    ...current,
                    status: value as MovementLedgerStatusFilter,
                  }))
                }
                disabled={isLoading}
              >
                <SelectTrigger
                  id="movement-filter-status"
                  className="h-11 rounded-xl border-border/80 bg-background/80"
                >
                  <SelectValue placeholder="Estado" />
                </SelectTrigger>
                <SelectContent>
                  {MOVEMENT_LEDGER_STATUS_FILTER_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="movement-filter-period">Periodo</Label>
              <Select
                value={filters.period}
                onValueChange={(value) =>
                  setFilters((current) => ({
                    ...current,
                    period: value,
                  }))
                }
                disabled={isLoading}
              >
                <SelectTrigger
                  id="movement-filter-period"
                  className="h-11 rounded-xl border-border/80 bg-background/80"
                >
                  <div className="flex items-center gap-2 text-foreground">
                    <Calendar className="h-4 w-4 shrink-0 text-primary" />
                    <SelectValue placeholder="Seleccionar periodo" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los periodos</SelectItem>
                  {periodOptions.map((period) => (
                    <SelectItem key={period} value={period}>
                      {formatPeriodOptionLabel(period)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-end">
              <button
                type="button"
                onClick={() => setFilters(DEFAULT_MOVEMENT_LEDGER_FILTERS)}
                disabled={!filtersActive || isLoading}
                className={cn(
                  "inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border px-3 text-sm font-medium transition-colors",
                  filtersActive
                    ? "border-primary/20 text-primary hover:bg-primary/5"
                    : "cursor-not-allowed border-border/60 text-muted-foreground/60",
                )}
              >
                <RotateCcw className="h-4 w-4" />
                Limpiar filtros
              </button>
            </div>
          </div>
        </div>

        {isLoading ? <TableSkeleton /> : null}

        {isError ? (
          <EmployerPanelUnavailableNotice
            message="El historial de movimientos no está disponible en este momento."
            description="Esta sección se habilitará cuando haya información para mostrar."
          />
        ) : null}

        {!isLoading && !isError ? (
          <div className="overflow-x-auto rounded-xl border border-border/80">
            <table className="w-full min-w-[1160px] text-sm">
              <thead>
                <tr className="border-b border-border bg-secondary/50 text-left">
                  <th className="px-4 py-3 font-semibold text-muted-foreground">
                    Código de transferencia
                  </th>
                  <th className="px-4 py-3 font-semibold text-muted-foreground">
                    Fecha y hora
                  </th>
                  <th className="px-4 py-3 font-semibold text-muted-foreground">
                    Tipo de movimiento
                  </th>
                  <th className="px-4 py-3 font-semibold text-muted-foreground">
                    Estado
                  </th>
                  <th className="px-4 py-3 font-semibold text-muted-foreground">
                    Cantidad de cuotas
                  </th>
                  <th className="px-4 py-3 font-semibold text-muted-foreground">
                    Evidencia
                  </th>
                  <th className="px-4 py-3 font-semibold text-muted-foreground">
                    Motivo
                  </th>
                  <th className="px-4 py-3 font-semibold text-muted-foreground">
                    Empleado
                  </th>
                  <th className="px-4 py-3 font-semibold text-muted-foreground">
                    Valor transferido al empleado
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredRecords.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-10 text-center">
                      <div className="mx-auto flex max-w-sm flex-col items-center gap-2 text-muted-foreground">
                        <BookOpen className="h-8 w-8 opacity-60" />
                        <p className="text-sm">{emptyMessage}</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredRecords.map((record) => (
                    <tr
                      key={record.id}
                      className="border-b border-border/70 last:border-0"
                    >
                      <td className="px-4 py-3.5 font-mono text-xs text-foreground">
                        {record.transferId}
                      </td>
                      <td className="px-4 py-3.5 text-muted-foreground">
                        {formatDateTime(record.occurredAt)}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium",
                            record.type === "adelanto"
                              ? "bg-primary/10 text-primary"
                              : "bg-[hsl(250_50%_32%)]/10 text-[hsl(250_50%_32%)]",
                          )}
                        >
                          {record.type === "adelanto" ? (
                            <Zap className="h-3 w-3" />
                          ) : (
                            <ArrowDownCircle className="h-3 w-3" />
                          )}
                          {record.type === "adelanto" ? "Adelanto" : "Cuota"}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <AuditStatusBadge
                          label={getMovementStatusLabel(record.status)}
                          tone={getMovementStatusTone(record.status)}
                        />
                      </td>
                      <td className="px-4 py-3.5 tabular-nums text-foreground">
                        {record.installments}
                      </td>
                      <td className="px-4 py-3.5">
                        {record.paymentEvidenceUrl ? (
                          <button
                            type="button"
                            onClick={() => setEvidenceRecord(record)}
                            className="text-sm font-medium text-primary transition-colors hover:text-primary/80 hover:underline"
                          >
                            Ver evidencia
                          </button>
                        ) : (
                          <span className="text-sm text-muted-foreground/60">
                            No disponible
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        {record.status === "rechazado" ? (
                          <button
                            type="button"
                            onClick={() => setReasonRecord(record)}
                            className="text-sm font-medium text-primary transition-colors hover:text-primary/80 hover:underline"
                          >
                            Ver motivo
                          </button>
                        ) : (
                          <span className="text-sm text-muted-foreground/60">
                            —
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 font-medium text-foreground">
                        {record.employeeName}
                      </td>
                      <td className="px-4 py-3.5 tabular-nums font-semibold text-foreground">
                        {formatCOP(record.netDisbursedAmount)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : null}

        {!isLoading && !isError && data ? (
          <p className="mt-4 text-xs text-muted-foreground">
            {filteredRecords.length} de {data.length} transacción
            {data.length === 1 ? "" : "es"} mostrada
            {filteredRecords.length === 1 ? "" : "s"}. Libro contable de
            auditoría financiera del desembolso al empleado; la comisión se
            concilia aparte por nómina.
          </p>
        ) : null}
      </div>

      <AdvancePaymentEvidenceDialog
        open={Boolean(evidenceRecord)}
        onOpenChange={(open) => {
          if (!open) setEvidenceRecord(null);
        }}
        evidenceUrl={evidenceRecord?.paymentEvidenceUrl ?? null}
        amount={evidenceRecord?.netDisbursedAmount}
        requestedAt={
          evidenceRecord ? new Date(evidenceRecord.occurredAt) : undefined
        }
      />

      <Dialog
        open={Boolean(reasonRecord)}
        onOpenChange={(open) => {
          if (!open) setReasonRecord(null);
        }}
      >
        <DialogContent className="max-w-md rounded-xl">
          <DialogHeader>
            <DialogTitle className="font-display">
              Motivo del rechazo
            </DialogTitle>
            <DialogDescription>
              {reasonRecord
                ? `Solicitud de ${reasonRecord.employeeName} · ${reasonRecord.transferId}`
                : "Detalle del motivo indicado por el administrador."}
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-xl border border-border/80 bg-secondary/30 p-4">
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
              {reasonRecord?.rejectionReason?.trim() ||
                "No se registró un motivo para este rechazo."}
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
