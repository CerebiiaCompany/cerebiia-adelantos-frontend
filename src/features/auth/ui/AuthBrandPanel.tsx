import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Shield, Wallet, Zap } from "lucide-react";
import { APP_NAME } from "@/shared/config/brand";
import { AuthBrandGuideList } from "./AuthBrandGuideList";
import type { AuthBrandGuideStep } from "./registerBrandPanelContent";

const highlights = [
  {
    icon: Zap,
    title: "Adelantos cada día hábil",
    description: "Enviamos el dinero de lunes a sábado, en horarios fijos.",
  },
  {
    icon: Shield,
    title: "Seguro y transparente",
    description: "Tus datos y transacciones siempre protegidos.",
  },
  {
    icon: Wallet,
    title: "Control total",
    description: "Empleados, empleadores y empresas en un solo lugar.",
  },
];

export interface AuthBrandPanelProps {
  title: ReactNode;
  description: ReactNode;
  steps?: AuthBrandGuideStep[];
  compactSteps?: AuthBrandGuideStep[];
}

/**
 * Panel de marca de las pantallas de acceso (solo desktop).
 * Ocupa exactamente el alto de la ventana y nunca hace scroll: en ventanas
 * bajas se esconden primero los beneficios y luego la descripción.
 */
export function AuthBrandPanel({
  title,
  description,
  steps,
  compactSteps,
}: AuthBrandPanelProps) {
  const showGuideSteps = steps && steps.length > 0;
  const panelCompactSteps =
    compactSteps && compactSteps.length > 0 ? compactSteps : steps;

  return (
    <section
      className="auth-brand-panel relative hidden h-[100dvh] w-[46%] shrink-0 flex-col overflow-hidden text-white lg:flex xl:w-[50%]"
      aria-label={`Presentación de ${APP_NAME}`}
    >
      <div className="relative z-10 flex h-full min-h-0 flex-col px-10 py-[clamp(1.5rem,5vh,3rem)] xl:px-14">
        <header className="shrink-0 animate-fade-in">
          <img
            src="/zupa-logo.png"
            alt={APP_NAME}
            className="-ml-4 h-[clamp(5rem,13vh,7.5rem)] w-auto"
          />
        </header>

        {/* safe center + overflow-hidden: si el contenido no cabe, nunca se
            pinta encima del logo ni del pie de página. */}
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden py-[clamp(1rem,4vh,2.5rem)] [justify-content:safe_center]">
          <div
            className={cn(
              "space-y-[clamp(1.25rem,4vh,2.75rem)]",
              showGuideSteps ? "max-w-[38rem]" : "max-w-[34rem]",
            )}
          >
            <div className="space-y-4">
              <h1
                className={cn(
                  "animate-stagger-up stagger-1 font-display font-extrabold leading-[1.02] tracking-[-0.04em]",
                  // Los títulos largos con guía de pasos usan una escala menor.
                  showGuideSteps
                    ? "text-[clamp(2rem,min(5.5vh,3.6vw),3.75rem)]"
                    : "text-[clamp(2.75rem,min(8.5vh,5.5vw),6rem)]",
                )}
              >
                {title}
              </h1>
              <p className="animate-stagger-up stagger-2 max-w-[28rem] text-base leading-relaxed xl:text-lg text-brand-lavender auth-short-hide-desc">
                {description}
              </p>
            </div>

            {showGuideSteps ? (
              <div className="auth-short-hide-list">
                <AuthBrandGuideList
                  steps={panelCompactSteps ?? []}
                  variant="compact"
                  className="auth-guide-compact"
                />
                <AuthBrandGuideList
                  steps={steps}
                  variant="full"
                  className="auth-guide-full"
                />
              </div>
            ) : (
              <ul className="auth-short-hide-list space-y-4">
                {highlights.map(({ icon: Icon, title: itemTitle, description: itemDescription }, index) => (
                  <li
                    key={itemTitle}
                    className={cn(
                      "animate-stagger-up flex items-start gap-4",
                      ["stagger-3", "stagger-4", "stagger-5"][index],
                    )}
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/[0.08] text-brand-lime">
                      <Icon className="h-5 w-5" strokeWidth={2} />
                    </div>
                    <div>
                      <p className="font-display font-semibold">{itemTitle}</p>
                      <p className="text-sm text-brand-lavender">{itemDescription}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <footer className="shrink-0">
          <p className="text-xs text-brand-lavender/70 xl:text-sm">
            © {new Date().getFullYear()} {APP_NAME}
          </p>
        </footer>
      </div>
    </section>
  );
}

export function AuthDefaultHeadline() {
  return (
    <>
      Tu plata.
      <br />
      Tus reglas.
    </>
  );
}
