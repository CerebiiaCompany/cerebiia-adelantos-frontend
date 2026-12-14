import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Clock, Landmark, PauseCircle, Zap } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AnimatedCurrency } from "@/components/ui/animated-number";
import { Button } from "@/components/ui/button";
import { PrimaryActionButton } from "@/components/ui/primary-action-button";
import { PageHeader } from "@/components/layout/PageHeader";
import { AdvanceSimulatorCard } from "@/features/advance/ui/AdvanceSimulatorCard";
import { AdvanceFeaturesTimeline } from "@/features/advance/ui/AdvanceFeaturesTimeline";
import { DisbursementCutoffNotice } from "@/features/advance/ui/DisbursementCutoffNotice";
import { AdvanceWindowBlockedNotice } from "@/features/advance/ui/AdvanceWindowBlockedNotice";
import { AdvanceReceipt } from "@/features/advance/ui/AdvanceReceipt";
import { AdvanceConfirmDialog } from "@/features/advance/ui/AdvanceConfirmDialog";
import { AdvanceDataSupportDialog } from "@/features/advance/ui/AdvanceDataSupportDialog";
import { CambiarCuentaBancariaDialog } from "@/features/advance/ui/CambiarCuentaBancariaDialog";
import { useMiCuentaBancaria } from "@/features/advance/model/useMiCuentaBancaria";
import { useAdelantoConfig } from "@/features/advance/model/useAdelantoConfig";
import { useCreateSolicitudAdelanto } from "@/features/advance/model/useCreateSolicitudAdelanto";
import { useEmpleadoMe } from "@/features/advance/model/useEmpleadoMe";
import {
  DISPONIBILIDAD_SERVICIO_QUERY_KEY,
  useDisponibilidadServicio,
} from "@/features/advance/model/useDisponibilidadServicio";
import { useEmployeeDashboard } from "@/features/dashboard";
import { PayrollCalendarDialog } from "@/features/dashboard/ui/PayrollCalendarDialog";
import { PayrollCalendarFab } from "@/features/dashboard/ui/PayrollCalendarFab";
import { useProfileView } from "@/features/auth";
import { ApiError } from "@/shared/api";
import { env } from "@/shared/config/env";
import { getAdvanceAvailabilityInfo, getDaysUntilPayment } from "@/shared/config/payrollCalendar";
import {
  calculateAdvanceTotalFee,
  DEFAULT_TARIFA_FIJA_POR_CUOTA,
} from "@/shared/config/advanceFees";
import {
  resolveEmpleadoAccountNumber,
  resolveEmpleadoAccountTypeLabel,
  resolveEmpleadoBankName,
  resolveEmpleadoCompanyName,
} from "@/features/advance/utils/empleadoBankingDisplay";
import { ADVANCE_MIN_AMOUNT } from "@/entities/advance";
import { cn } from "@/lib/utils";

const COUNT_DURATION = 450;

export default function Adelanto() {
  const [amount, setAmount] = useState(0);
  const [installments, setInstallments] = useState(1);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const [payrollCalendarOpen, setPayrollCalendarOpen] = useState(false);
  const [cuentaDialogOpen, setCuentaDialogOpen] = useState(false);
  const { data: miCuenta, refetch: refetchMiCuenta } = useMiCuentaBancaria();
  // Banco deshabilitado para dispersión: no se puede pedir hasta cambiar la cuenta.
  const bancoNoHabilitado = miCuenta?.banco_habilitado === false;
  const dashboard = useEmployeeDashboard();
  const profile = useProfileView();
  const { data: empleadoMe } = useEmpleadoMe();
  const queryClient = useQueryClient();
  const { data: disponibilidad } = useDisponibilidadServicio();
  // Empresa suspendida o en mora con Cerebiia: no se pueden pedir adelantos.
  const fueraDeVentana = disponibilidad?.codigo === "fuera_de_ventana";
  const servicioPausado =
    disponibilidad?.puede_solicitar === false && !fueraDeVentana;
  const {
    data: adelantoConfig,
    solicitudActiva,
    primeraCuotaGratisDisponible,
    cumpleAntiguedadMinima,
    antiguedadMinimaDias,
    mensajeAntiguedad,
  } = useAdelantoConfig();
  const { mutate: createSolicitud, isPending: isSubmitting } =
    useCreateSolicitudAdelanto();

  const tarifaFijaPorCuota =
    adelantoConfig?.tarifaFijaPorCuota ?? DEFAULT_TARIFA_FIJA_POR_CUOTA;
  const minAdvanceAmount =
    adelantoConfig?.montoMinimoAdelanto ?? ADVANCE_MIN_AMOUNT;
  const maxInstallments = adelantoConfig?.numeroMaximoCuotas ?? 3;
  const maxAmount = dashboard?.availableAdvance ?? 0;
  const feeOptions = { primeraCuotaGratis: primeraCuotaGratisDisponible };
  const fee = calculateAdvanceTotalFee(
    tarifaFijaPorCuota,
    installments,
    amount,
    feeOptions,
  );
  const total = amount;

  useEffect(() => {
    if (installments > maxInstallments) {
      setInstallments(maxInstallments);
    }
  }, [installments, maxInstallments]);
  const installmentValue = Math.round(amount / installments);
  const bankName = resolveEmpleadoBankName(empleadoMe, profile);
  const accountTypeLabel = resolveEmpleadoAccountTypeLabel(empleadoMe, profile);
  const accountNumber = resolveEmpleadoAccountNumber(empleadoMe, profile);
  const companyName = resolveEmpleadoCompanyName(empleadoMe, profile);
  const documentNumber =
    empleadoMe?.documento?.trim() || profile?.documentNumber || "—";
  const fullName =
    empleadoMe?.nombre?.trim() || profile?.fullName || "Empleado";
  const advanceAvailability = useMemo(() => getAdvanceAvailabilityInfo(), []);
  // El servidor manda: el reloj del celular puede estar mal.
  const isAdvanceWindowOpen =
    advanceAvailability.canRequestAdvance && !fueraDeVentana;
  const hasAcceptedTerms =
    empleadoMe?.acepto_tratamiento_datos_y_terminos !== false;
  const canRequest =
    !servicioPausado &&
    !bancoNoHabilitado &&
    isAdvanceWindowOpen &&
    cumpleAntiguedadMinima &&
    hasAcceptedTerms &&
    !solicitudActiva &&
    maxAmount >= minAdvanceAmount &&
    amount >= minAdvanceAmount &&
    amount <= maxAmount;
  const daysUntilPayment = useMemo(() => getDaysUntilPayment(), []);

  if (showReceipt) {
    return (
      <div className="mx-auto max-w-2xl py-2">
        <AdvanceReceipt
          amount={amount}
          transactionFeeAmount={fee}
          tarifaFijaPorCuota={tarifaFijaPorCuota}
          installments={installments}
          onBack={() => {
            setShowReceipt(false);
            setAmount(0);
          }}
        />
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-2xl animate-fade-in space-y-6">
      <PageHeader
        icon={Zap}
        title="Solicitar adelanto"
        description="Selecciona el monto y confirma en un clic"
      />

      <PayrollCalendarFab
        onClick={() => setPayrollCalendarOpen(true)}
        daysUntilPayment={daysUntilPayment}
      />

      <PayrollCalendarDialog
        open={payrollCalendarOpen}
        onOpenChange={setPayrollCalendarOpen}
      />

      {servicioPausado ? (
        <Alert className="border-amber-500/40 bg-amber-500/10 text-amber-950 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100">
          <PauseCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          <AlertTitle className="font-semibold text-amber-900 dark:text-amber-200">
            Servicio de adelantos pausado
          </AlertTitle>
          <AlertDescription className="text-amber-800 dark:text-amber-300">
            {disponibilidad?.mensaje ??
              "Por ahora no puedes solicitar adelantos. Comunícate con el área de nómina de tu empresa."}
          </AlertDescription>
        </Alert>
      ) : null}

      {bancoNoHabilitado ? (
        <Alert className="border-amber-500/40 bg-amber-500/10 text-amber-950">
          <Landmark className="h-4 w-4 text-amber-600" />
          <AlertTitle className="font-semibold text-amber-900">
            Actualiza tu cuenta bancaria
          </AlertTitle>
          <AlertDescription className="space-y-3 text-amber-800">
            <p>
              {miCuenta?.banco_nombre ?? "Tu banco"} ya no está habilitado para recibir
              adelantos. Cambia tu banco y número de cuenta para poder solicitar.
            </p>
            <Button
              type="button"
              size="sm"
              onClick={() => setCuentaDialogOpen(true)}
            >
              Cambiar cuenta bancaria
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      {!isAdvanceWindowOpen ? (
        <AdvanceWindowBlockedNotice
          onOpenCalendar={() => setPayrollCalendarOpen(true)}
        />
      ) : null}

      {!cumpleAntiguedadMinima ? (
        <Alert className="border-amber-500/40 bg-amber-500/10 text-amber-950 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100">
          <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          <AlertTitle className="font-semibold text-amber-900 dark:text-amber-200">
            Requisito de antigüedad mínima
          </AlertTitle>
          <AlertDescription className="text-amber-800 dark:text-amber-300">
            {`Aún no cumples con el tiempo mínimo en la empresa para solicitar adelantos. Requisito: ${antiguedadMinimaDias} días.`}
          </AlertDescription>
        </Alert>
      ) : null}

      <DisbursementCutoffNotice
        canRequestToday={
          !servicioPausado &&
          !bancoNoHabilitado &&
          isAdvanceWindowOpen &&
          cumpleAntiguedadMinima &&
          !solicitudActiva
        }
      />

      <AdvanceSimulatorCard
        amount={amount}
        onAmountChange={setAmount}
        installments={installments}
        onInstallmentsChange={setInstallments}
        maxAmount={maxAmount}
        minAmount={minAdvanceAmount}
        maxInstallments={maxInstallments}
        tarifaFijaPorCuota={tarifaFijaPorCuota}
        fee={fee}
        total={total}
        installmentValue={installmentValue}
        primeraCuotaGratis={primeraCuotaGratisDisponible}
        disabled={
          servicioPausado || !isAdvanceWindowOpen || !cumpleAntiguedadMinima
        }
      />

      <div
        className={cn(
          "transition-opacity duration-300",
          (servicioPausado ||
            !isAdvanceWindowOpen ||
            !cumpleAntiguedadMinima) &&
            "pointer-events-none opacity-50",
        )}
      >
        <AdvanceFeaturesTimeline />
      </div>
      <PrimaryActionButton
        type="button"
        onClick={() => setConfirmOpen(true)}
        disabled={!canRequest}
        className={cn(
          "w-full py-4 font-display text-lg font-bold",
          canRequest && "animate-pulse-glow",
        )}
      >
        {servicioPausado ? (
          "Servicio de adelantos pausado"
        ) : bancoNoHabilitado ? (
          "Actualiza tu cuenta bancaria"
        ) : !isAdvanceWindowOpen ? (
          "No puedes adelantar hoy"
        ) : !cumpleAntiguedadMinima ? (
          "Antigüedad mínima no cumplida"
        ) : !hasAcceptedTerms ? (
          "Debes aceptar términos y tratamiento de datos"
        ) : solicitudActiva ? (
          "Tienes una solicitud en curso"
        ) : maxAmount < minAdvanceAmount ? (
          "Saldo disponible menor al mínimo"
        ) : amount > 0 && amount < minAdvanceAmount ? (
          "Monto menor al mínimo"
        ) : canRequest ? (
          <>
            Solicitar{" "}
            <AnimatedCurrency
              value={amount}
              className="inline"
              duration={COUNT_DURATION}
            />
          </>
        ) : (
          "Selecciona un monto"
        )}
      </PrimaryActionButton>

      <AdvanceConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        identity={{
          initials: profile?.initials ?? "?",
          fullName,
          company: companyName === "—" ? "Empresa vinculada" : companyName,
          documentNumber,
          bankName,
          accountTypeLabel,
          accountNumber,
        }}
        amount={amount}
        total={total}
        fee={fee}
        installments={installments}
        installmentValue={installmentValue}
        primeraCuotaGratis={primeraCuotaGratisDisponible}
        isSubmitting={isSubmitting}
        onReportIncorrectData={() => {
          setConfirmOpen(false);
          setSupportOpen(true);
        }}
        onConfirm={() => {
          if (!env.apiUrl) {
            toast.error(
              "La solicitud de adelanto requiere conexión con el servidor.",
            );
            return;
          }

          createSolicitud(
            { amount, numeroCuotas: installments },
            {
              onSuccess: () => {
                setConfirmOpen(false);
                setShowReceipt(true);
              },
              onError: (error) => {
                // El backend volvió a validar y la empresa quedó en mora/suspendida,
                // o ya pasó el último día habilitado del mes:
                // refrescar para mostrar el aviso y bloquear el botón.
                if (error instanceof ApiError && error.status === 403) {
                  void queryClient.invalidateQueries({
                    queryKey: DISPONIBILIDAD_SERVICIO_QUERY_KEY,
                  });
                }
                // El banco se deshabilitó mientras tanto: al refrescar, el guard
                // global de AppLayout abre el cambio de cuenta obligatorio.
                if (
                  error instanceof ApiError &&
                  (error.body as Record<string, unknown> | null)?.codigo ===
                    "banco_no_habilitado"
                ) {
                  setConfirmOpen(false);
                  void refetchMiCuenta();
                }
                const message =
                  error instanceof ApiError
                    ? error.message
                    : "No pudimos enviar la solicitud. Inténtalo de nuevo.";
                toast.error(message);
              },
            },
          );
        }}
      />

      <CambiarCuentaBancariaDialog
        open={cuentaDialogOpen}
        onOpenChange={setCuentaDialogOpen}
        cuentaActual={miCuenta}
      />

      <AdvanceDataSupportDialog
        open={supportOpen}
        onOpenChange={setSupportOpen}
      />
    </div>
  );
}
