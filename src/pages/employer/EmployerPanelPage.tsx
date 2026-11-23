import { useMemo, useState } from "react";
import { Calendar, ClipboardList, Percent } from "lucide-react";
import { AnimatedNumber } from "@/components/ui/animated-number";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/features/auth";
import {
  EmployerAdvanceAdoptionCard,
  EmployerMetricStatCard,
  EmployerNominaDescuentosPanel,
  EmployerPanelUnavailableNotice,
  useEmpleadosMetricas,
  useEmployerCompanyAdvances,
  useEmployerConfig,
} from "@/features/employer-panel";
import { isSystemUserSession } from "@/shared/api";
import { useTimeBasedGreeting } from "@/hooks/useTimeBasedGreeting";
import { formatCOP } from "@/shared/lib";

function currentPeriodKey(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${now.getFullYear()}-${month}`;
}

function formatPeriodOptionLabel(periodKey: string): string {
  const [year, month] = periodKey.split("-").map(Number);
  if (!year || !month) return periodKey;
  const date = new Date(year, month - 1, 1);
  const label = date.toLocaleDateString("es-CO", {
    month: "long",
    year: "numeric",
  });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export default function EmployerPanelPage() {
  const { session } = useAuth();
  const [selectedPeriod, setSelectedPeriod] = useState(currentPeriodKey);

  const {
    data: metricas,
    isLoading: isLoadingMetricas,
    isError: isMetricasError,
  } = useEmpleadosMetricas();
  const {
    data: adelantoConfig,
    isLoading: isLoadingConfig,
    isError: isConfigError,
  } = useEmployerConfig();
  const { data: advancesData } = useEmployerCompanyAdvances();

  const periodOptions = useMemo(() => {
    const months = new Set<string>();
    months.add(currentPeriodKey());

    (advancesData?.advances ?? []).forEach((adv) => {
      const startKey = adv.requestedAt?.slice(0, 7);
      if (startKey) months.add(startKey);

      if (Array.isArray(adv.cuotas)) {
        adv.cuotas.forEach((c) => {
          const cutKey = c.fecha_corte?.slice(0, 7);
          if (cutKey) months.add(cutKey);
        });
      }
    });

    return Array.from(months).sort((a, b) => b.localeCompare(a));
  }, [advancesData?.advances]);

  const total = metricas?.total ?? 0;
  const activos = metricas?.activos ?? 0;
  const preRegistrados = metricas?.pre_registrados ?? 0;
  const inactivos = metricas?.inactivos ?? 0;
  const activosPct =
    total > 0 ? Math.round((activos / total) * 100) : 0;

  const displayName =
    session && isSystemUserSession(session)
      ? session.user.full_name
      : "Administrador";
  const greeting = useTimeBasedGreeting(displayName);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <section className="brand-hero" aria-labelledby="employer-greeting">
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h1
              id="employer-greeting"
              className="font-display text-2xl font-extrabold leading-tight tracking-[-0.035em] sm:text-[32px]"
            >
              {greeting.title}
            </h1>
            <p className="mt-1.5 text-sm text-brand-lavender sm:text-base">
              Gestiona adelantos, empleados y solicitudes de tu empresa
            </p>
          </div>
          <div className="w-full shrink-0 space-y-1.5 sm:w-60">
            <label htmlFor="employer-periodo" className="text-xs text-brand-lavender">
              Periodo
            </label>
            <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
              <SelectTrigger
                id="employer-periodo"
                className="h-11 rounded-xl border-white/15 bg-white/[0.08] text-white focus:ring-brand-lime [&>svg]:text-brand-lavender"
              >
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 shrink-0 text-brand-lime" />
                  <SelectValue placeholder="Seleccionar periodo" />
                </div>
              </SelectTrigger>
              <SelectContent>
                {periodOptions.map((period) => (
                  <SelectItem key={period} value={period}>
                    {formatPeriodOptionLabel(period)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="relative mt-8 grid gap-7 min-[1360px]:grid-cols-[minmax(0,1.1fr)_minmax(0,2fr)] min-[1360px]:items-end">
          <div className="min-w-0">
            <p className="text-sm font-medium text-brand-lavender">
              Nómina habilitada para adelantos
            </p>
            <div className="brand-hero-figure mt-2 text-[44px] text-brand-lime sm:text-6xl">
              {isLoadingMetricas ? (
                <span className="text-brand-lavender/60">—</span>
              ) : (
                <>
                  <AnimatedNumber value={activosPct} />%
                </>
              )}
            </div>
            <p className="mt-2 text-sm text-brand-lavender">
              {total > 0
                ? `${activos} de ${total} empleados ya pueden pedir adelantos`
                : "Aún no tienes empleados en nómina"}
            </p>
          </div>

          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-0">
            <HeroStat label="Activos" value={activos} sub="Pueden operar hoy" />
            <HeroStat
              label="Por activar"
              value={preRegistrados}
              sub="Pre-registrados sin cuenta"
            />
            <HeroStat label="Inactivos" value={inactivos} sub="Sin acceso a adelantos" />
          </dl>
        </div>
      </section>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 xl:items-stretch">
        <EmployerMetricStatCard
          label="Empleados en nómina"
          value={total}
          icon={ClipboardList}
          isLoading={isLoadingMetricas}
          hasError={isMetricasError}
          hint="Planta completa registrada"
          segments={[
            { value: activos, tone: "primary" },
            { value: preRegistrados, tone: "warning" },
            { value: inactivos, tone: "muted" },
          ]}
          chips={[
            { label: "activos", value: activos, tone: "primary" },
            { label: "pendientes", value: preRegistrados, tone: "warning" },
            { label: "inactivos", value: inactivos, tone: "muted" },
          ]}
        />

        <EmployerAdvanceAdoptionCard
          totalNomina={total}
          selectedPeriod={selectedPeriod}
          isLoadingMetricas={isLoadingMetricas}
          hasMetricasError={isMetricasError}
        />

        <div className="glass-card glow-border relative overflow-hidden flex h-full flex-col rounded-xl p-5 md:p-6">
          <Percent
            className="pointer-events-none absolute -bottom-3 -right-2 sm:-bottom-4 sm:-right-3 h-20 w-20 sm:h-24 sm:w-24 md:h-28 md:w-28 hidden"
            strokeWidth={1.25}
            aria-hidden
          />

          <div className="relative mb-3 flex items-center justify-between gap-2">
            <p className="text-[13px] font-medium text-muted-foreground">
              Reglas de adelanto
            </p>
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-lime/35">
              <Percent className="h-4 w-4 text-primary" strokeWidth={2.25} />
            </span>
          </div>
          {isLoadingConfig ? (
            <div className="mt-auto space-y-2.5 py-1">
              <Skeleton className="h-4 w-44 rounded-md" />
              <Skeleton className="h-4 w-32 rounded-md" />
              <Skeleton className="h-4 w-36 rounded-md" />
              <Skeleton className="h-4 w-40 rounded-md" />
            </div>
          ) : isConfigError || !adelantoConfig ? (
            <p className="text-xs sm:text-sm text-muted-foreground">
              Configuración global no disponible temporalmente.
            </p>
          ) : (
            <ul className="relative mt-auto space-y-1 sm:space-y-1.5 text-[11px] sm:text-sm text-foreground">
              <li>
                Tope:{" "}
                <span className="font-semibold">
                  {adelantoConfig.porcentajeMaximoAdelanto}%
                </span>{" "}
                salario
              </li>
              <li>
                Cuotas máx:{" "}
                <span className="font-semibold">
                  {adelantoConfig.numeroMaximoCuotas}
                </span>
              </li>
              <li>
                Tarifa/cuota:{" "}
                <span className="font-semibold">
                  {formatCOP(adelantoConfig.tarifaFijaPorCuota)}
                </span>
              </li>
              <li>
                Plazo máx:{" "}
                <span className="font-semibold">
                  {adelantoConfig.plazoMaximoDias} días
                </span>
              </li>
            </ul>
          )}
        </div>
      </div>

      {isMetricasError ? (
        <EmployerPanelUnavailableNotice
          layout="inline"
          message="Información de empleados no disponible temporalmente."
          description="Algunos indicadores del panel pueden mostrarse incompletos. Intenta de nuevo más tarde."
        />
      ) : null}

      <EmployerNominaDescuentosPanel
        selectedPeriod={selectedPeriod}
        onPeriodChange={setSelectedPeriod}
      />
    </div>
  );
}

function HeroStat({
  label,
  value,
  sub,
}: {
  label: string;
  value: number;
  sub: string;
}) {
  return (
    <div className="brand-hero-stat">
      <dt className="text-[13px] font-medium text-brand-lavender">{label}</dt>
      <dd className="mt-1.5 font-display text-2xl font-extrabold tracking-[-0.03em]">
        <AnimatedNumber value={value} />
      </dd>
      <dd className="mt-1 text-xs text-brand-lavender/80">{sub}</dd>
    </div>
  );
}
