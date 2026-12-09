import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { APP_NAME, APP_TAGLINE } from "@/shared/config/brand";

import { AuthFormPanelBackground } from "@/features/auth/ui/AuthFormPanelBackground";
import { AuthPageTransition } from "@/features/auth/ui/AuthPageTransition";

interface AuthPageShellProps {
  brandPanel: ReactNode;
  children: ReactNode;
  mobileGuide?: ReactNode;
  /**
   * Titular grande de la cabecera móvil. Si se omite, la cabecera móvil es
   * compacta (logo + eslogan) para dejar más espacio al formulario.
   */
  mobileHeadline?: ReactNode;
}

/**
 * Motivo gráfico de la cabecera móvil: los dos puntos de la "Ü" del logotipo,
 * ampliados y recortados contra el borde superior derecho.
 */
function UmlautMotif({ compact }: { compact: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute flex",
        compact
          ? "-right-4 -top-5 gap-3"
          : "-right-5 -top-7 gap-4",
      )}
    >
      <span
        className={cn(
          "block rounded-lg bg-brand-lime",
          compact ? "h-12 w-12" : "h-20 w-20",
        )}
      />
      <span
        className={cn(
          "block rounded-lg bg-brand-lime",
          compact ? "h-12 w-12" : "h-20 w-20",
        )}
      />
    </div>
  );
}

function AuthMobileHero({ headline }: { headline?: ReactNode }) {
  const compact = !headline;

  return (
    <header
      className={cn(
        "relative overflow-hidden bg-brand-navy px-6 text-white lg:hidden",
        compact ? "pb-12 pt-6" : "pb-16 pt-6",
      )}
    >
      <UmlautMotif compact={compact} />

      <img
        src="/zupa-logo.png"
        alt={APP_NAME}
        className={cn("relative -ml-2.5 w-auto", compact ? "h-11" : "h-14")}
      />

      {headline ? (
        <h1 className="relative mt-10 max-w-[11ch] font-display text-[clamp(2.75rem,13vw,4rem)] font-extrabold leading-[0.95] tracking-[-0.045em]">
          {headline}
        </h1>
      ) : (
        <p className="relative mt-3 text-sm font-medium text-brand-lavender">
          {APP_TAGLINE}
        </p>
      )}
    </header>
  );
}

export function AuthPageShell({
  brandPanel,
  children,
  mobileGuide,
  mobileHeadline,
}: AuthPageShellProps) {
  return (
    <main className="relative flex min-h-[100dvh] flex-col overflow-x-hidden bg-brand-navy lg:h-[100dvh] lg:max-h-[100dvh] lg:flex-row lg:overflow-hidden lg:bg-white">
      {brandPanel}

      <AuthMobileHero headline={mobileHeadline} />

      {/* En móvil el formulario es una hoja que sube sobre la cabecera. */}
      <section className="relative z-10 -mt-7 flex min-w-0 flex-1 flex-col overflow-hidden rounded-t-[1.75rem] bg-white shadow-[0_-12px_32px_-12px_hsl(243_52%_8%/0.45)] lg:mt-0 lg:h-full lg:min-h-0 lg:rounded-none lg:shadow-none">
        <AuthFormPanelBackground />

        <div className="auth-form-scroll relative z-10 flex flex-1 flex-col lg:min-h-0 lg:overflow-y-auto lg:overscroll-y-contain">
          <div className="flex flex-1 flex-col px-6 pb-8 pt-8 sm:px-10 sm:pt-10 lg:min-h-full lg:py-[clamp(1rem,4vh,2.5rem)]">
            <div className="flex w-full min-w-0 flex-col items-stretch lg:my-auto lg:items-center">
              <AuthPageTransition className="flex w-full min-w-0 max-w-full flex-col items-stretch lg:items-center">
                {mobileGuide}
                {children}
              </AuthPageTransition>
            </div>

            <p className="mt-auto w-full shrink-0 pt-10 text-center text-xs text-muted-foreground lg:hidden">
              © {new Date().getFullYear()} {APP_NAME}
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
