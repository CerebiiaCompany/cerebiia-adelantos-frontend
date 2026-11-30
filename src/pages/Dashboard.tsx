import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FirstFreeAdvanceBanner } from "@/features/dashboard/ui/FirstFreeAdvanceBanner";
import { PayrollCalendarDialog } from "@/features/dashboard/ui/PayrollCalendarDialog";
import { PayrollCalendarFab } from "@/features/dashboard/ui/PayrollCalendarFab";
import { RequestShortcutsBar } from "@/features/dashboard/ui/RequestShortcutsBar";
import { useEmployeeDashboard } from "@/features/dashboard";
import { useAdelantoConfig } from "@/features/advance/model/useAdelantoConfig";
import { useTimeBasedGreeting } from "@/hooks/useTimeBasedGreeting";
import {
  getDaysUntilPayment,
  getNextPaymentDate,
} from "@/shared/config/payrollCalendar";
import { ROUTES } from "@/shared/config/routes";
import { Badge } from "@/components/ui/badge";
import {
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
  CheckCircle2,
  Clock,
  TrendingUp,
  XCircle,
  Zap,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import {
  AnimatedCurrency,
  AnimatedNumber,
} from "@/components/ui/animated-number";
import { formatChartAxisMoney } from "@/shared/lib/currency";

const CHART_COLORS = {
  ingresos: "hsl(243, 52%, 14.7%)",
  adelantos: "hsl(78, 80%, 42%)",
} as const;

const formatCOP = (v: number) => `$${v.toLocaleString("es-CO")}`;

const ACTIVITY_STAGGER_MS = 120;
const ACTIVITY_COUNT_DURATION_MS = 650;
const ACTIVITY_COUNT_DELAY_OFFSET_MS = 100;

export default function Dashboard() {
  const navigate = useNavigate();
  const dashboard = useEmployeeDashboard();
  const { primeraCuotaGratisDisponible } = useAdelantoConfig();
  const greeting = useTimeBasedGreeting(dashboard?.displayName ?? "Empleado");
  const [payrollCalendarOpen, setPayrollCalendarOpen] = useState(false);

  const nextPayment = useMemo(() => getNextPaymentDate(), []);
  const daysUntilPayment = useMemo(() => getDaysUntilPayment(), []);
  const nextPaymentLabel = useMemo(
    () =>
      nextPayment.toLocaleDateString("es-CO", {
        day: "numeric",
        month: "short",
      }),
    [nextPayment],
  );

  if (!dashboard) return null;

  const {
    salary,
    availableAdvance,
    maxAdvanceLimit,
    advancePercentage,
    isNominaLoading,
    accruedSalaryMonth,
    diasLaboradosMes,
    accumulatedIncome,
    incomeToday,
    totalAdvancedThisMonth,
    chartData,
    recentActivity,
  } = dashboard;

  return (
    <div className="space-y-6">
      <section className="brand-hero" aria-labelledby="employee-greeting">
        <div className="relative">
          <div className="min-w-0">
            <h1
              id="employee-greeting"
              className="font-display text-2xl font-extrabold leading-tight tracking-[-0.035em] sm:text-[32px]"
            >
              {greeting.title}
            </h1>
            <p className="mt-1.5 text-sm text-brand-lavender sm:text-base">
              {greeting.description}
            </p>
          </div>
        </div>

        <div className="relative mt-8 grid gap-7 min-[1360px]:grid-cols-[minmax(0,1.1fr)_minmax(0,2fr)] min-[1360px]:items-end">
          <div className="min-w-0">
            <p className="text-sm font-medium text-brand-lavender">
              Disponible para adelanto
            </p>
            <div className="brand-hero-figure mt-2 text-[44px] text-brand-lime sm:text-6xl">
              {isNominaLoading ? (
                <span className="text-brand-lavender/60">—</span>
              ) : (
                <AnimatedCurrency value={availableAdvance} />
              )}
            </div>
            <p className="mt-2 text-sm text-brand-lavender">
              {isNominaLoading ? (
                "Cargando tu nómina…"
              ) : (
                <>
                  Tope de{" "}
                  <AnimatedCurrency
                    value={maxAdvanceLimit}
                    className="inline font-semibold text-white"
                    duration={700}
                  />
                  {advancePercentage ? (
                    <span
                      title={`Calculado como el ${advancePercentage}% del ingreso de salario acumulado según los días laborados este mes, no sobre el sueldo total mensual.`}
                    >
                      {" "}
                      ({advancePercentage}% de lo laborado)
                    </span>
                  ) : null}
                </>
              )}
            </p>
            <button
              type="button"
              onClick={() => navigate(ROUTES.employee.adelanto)}
              className="brand-hero-cta mt-6"
            >
              <Zap className="h-4 w-4" strokeWidth={2.5} aria-hidden />
              Solicitar adelanto
            </button>
          </div>

          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-0">
            <HeroStat
              label="Salario acumulado"
              value={<AnimatedCurrency value={accruedSalaryMonth} />}
              sub={
                diasLaboradosMes === 1
                  ? "1 día laborado este mes"
                  : `${diasLaboradosMes} días laborados este mes`
              }
            />
            <HeroStat
              label="Adelantado este mes"
              value={<AnimatedCurrency value={totalAdvancedThisMonth} />}
              sub="Se descuenta de tu próxima nómina"
            />
            <HeroStat
              label="Próximo pago"
              value={nextPaymentLabel}
              sub={
                daysUntilPayment === 1
                  ? "Falta 1 día"
                  : `Faltan ${daysUntilPayment} días`
              }
            />
          </dl>
        </div>
      </section>

      <RequestShortcutsBar />

      <PayrollCalendarFab
        onClick={() => setPayrollCalendarOpen(true)}
        daysUntilPayment={daysUntilPayment}
      />

      <PayrollCalendarDialog
        open={payrollCalendarOpen}
        onOpenChange={setPayrollCalendarOpen}
      />

      {primeraCuotaGratisDisponible ? <FirstFreeAdvanceBanner /> : null}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="glass-card p-5 lg:col-span-2">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="font-display font-semibold text-foreground">
              Ingresos vs Adelantos
            </h3>
            <div className="flex flex-wrap items-center gap-4">
              <ChartLegendItem
                color={CHART_COLORS.ingresos}
                label="Ingresos"
              />
              <ChartLegendItem
                color={CHART_COLORS.adelantos}
                label="Adelantos"
              />
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorIngresos" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="5%"
                      stopColor={CHART_COLORS.ingresos}
                      stopOpacity={0.3}
                    />
                    <stop
                      offset="95%"
                      stopColor={CHART_COLORS.ingresos}
                      stopOpacity={0}
                    />
                  </linearGradient>
                  <linearGradient id="colorAdelantos" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="5%"
                      stopColor={CHART_COLORS.adelantos}
                      stopOpacity={0.3}
                    />
                    <stop
                      offset="95%"
                      stopColor={CHART_COLORS.adelantos}
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="name"
                  stroke="hsl(220, 10%, 70%)"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="hsl(220, 10%, 70%)"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  domain={[0, "auto"]}
                  allowDecimals={false}
                  tickFormatter={formatChartAxisMoney}
                />
                <Tooltip
                  contentStyle={{
                    background: "hsl(0, 0%, 100%)",
                    border: "1px solid hsl(220, 14%, 90%)",
                    borderRadius: "8px",
                    color: "hsl(220, 20%, 12%)",
                    fontSize: "12px",
                    boxShadow: "0 4px 24px hsl(220 40% 50% / 0.08)",
                  }}
                  formatter={(value: number, name: string) => [
                    formatCOP(value),
                    name === "ingresos" ? "Ingresos" : "Adelantos",
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey="ingresos"
                  name="ingresos"
                  stroke={CHART_COLORS.ingresos}
                  fill="url(#colorIngresos)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="adelantos"
                  name="adelantos"
                  stroke={CHART_COLORS.adelantos}
                  fill="url(#colorAdelantos)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card p-5">
          <h3 className="mb-4 font-display font-semibold text-foreground">
            Actividad reciente
          </h3>
          <div className="space-y-3">
            {recentActivity.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border/80 px-4 py-6 text-center text-sm text-muted-foreground">
                Aún no tienes movimientos. Cuando solicites un adelanto, verás
                tu actividad aquí.
              </p>
            ) : (
              recentActivity.map((item, i) => (
              <div
                key={(item.id || item.desc) + item.date + i}
                className="group/activity-item animate-activity-item-enter flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-secondary/30"
                style={{ animationDelay: `${i * ACTIVITY_STAGGER_MS}ms` }}
              >
                <span
                  className={cn(
                    "inline-flex shrink-0 items-center justify-center rounded-lg p-2",
                    item.type === "ingreso"
                      ? "text-primary bg-primary/10 activity-icon-motion-ingreso"
                      : item.status === "solicitado"
                        ? "text-purple-600 bg-purple-500/10 dark:text-purple-400 dark:bg-purple-500/15 activity-icon-motion-adelanto"
                        : item.status === "rechazado"
                          ? "text-red-600 bg-red-500/10 dark:text-red-400 dark:bg-red-500/15"
                          : "text-emerald-600 bg-emerald-500/10 dark:text-emerald-400 dark:bg-emerald-500/15 activity-icon-motion-adelanto",
                  )}
                >
                  {item.type === "ingreso" ? (
                    <ArrowUpRight className="h-4 w-4" strokeWidth={2.25} />
                  ) : item.status === "rechazado" ? (
                    <XCircle className="h-4 w-4" strokeWidth={2.25} />
                  ) : item.status === "solicitado" ? (
                    <Clock className="h-4 w-4" strokeWidth={2.25} />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" strokeWidth={2.25} />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-medium text-foreground">
                      {item.desc}
                    </p>
                    {item.status ? (
                      <Badge
                        variant="outline"
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide border",
                          item.status === "solicitado" &&
                            "border-purple-300 bg-purple-100 text-purple-700 dark:border-purple-500/30 dark:bg-purple-950/50 dark:text-purple-300",
                          item.status === "rechazado" &&
                            "border-red-300 bg-red-100 text-red-700 dark:border-red-500/30 dark:bg-red-950/50 dark:text-red-300",
                          item.status === "aprobado" &&
                            "border-emerald-300 bg-emerald-100 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-950/50 dark:text-emerald-300",
                          item.status === "pagado" &&
                            "border-sky-300 bg-sky-100 text-sky-700 dark:border-sky-500/30 dark:bg-sky-950/50 dark:text-sky-300",
                        )}
                      >
                        {item.statusLabel || (
                          item.status === "solicitado"
                            ? "Solicitado"
                            : item.status === "rechazado"
                              ? "Rechazado"
                              : item.status === "pagado"
                                ? "Pagado"
                                : "Aprobado"
                        )}
                      </Badge>
                    ) : null}
                  </div>
                  <p className="text-xs text-muted-foreground">{item.date}</p>
                </div>
                <AnimatedCurrency
                  value={Math.abs(item.amount)}
                  sign={item.amount > 0 ? "+" : "-"}
                  className={cn(
                    "text-sm font-semibold",
                    item.status === "rechazado"
                      ? "text-red-500 line-through opacity-80 dark:text-red-400"
                      : item.status === "solicitado"
                        ? "text-purple-600 dark:text-purple-400"
                        : item.amount > 0
                          ? "text-primary"
                          : "text-foreground",
                  )}
                  duration={ACTIVITY_COUNT_DURATION_MS}
                  delay={i * ACTIVITY_STAGGER_MS + ACTIVITY_COUNT_DELAY_OFFSET_MS}
                />
              </div>
              ))
            )}
          </div>
        </div>
      </div>

    </div>
  );
}

function ChartLegendItem({
  color,
  label,
}: {
  color: string;
  label: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <span
        className="h-3 w-3 shrink-0 rounded-sm shadow-sm"
        style={{ backgroundColor: color }}
        aria-hidden
      />
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
    </div>
  );
}

function HeroStat({
  label,
  value,
  sub,
}: {
  label: string;
  value: ReactNode;
  sub: ReactNode;
}) {
  return (
    <div className="brand-hero-stat">
      <dt className="text-[13px] font-medium text-brand-lavender">{label}</dt>
      <dd className="mt-1.5 font-display text-2xl font-extrabold tracking-[-0.03em]">
        {value}
      </dd>
      <dd className="mt-1 text-xs text-brand-lavender/80">{sub}</dd>
    </div>
  );
}
