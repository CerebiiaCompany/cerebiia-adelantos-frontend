import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import { AppAnimatedBackground } from "@/components/AppAnimatedBackground";
import { NotificationPopover } from "@/components/header/NotificationPopover";
import { UserProfilePopover } from "@/components/header/UserProfilePopover";
import { SupportFab } from "@/features/support";
import { Outlet, useLocation } from "react-router-dom";
import { CuentaBancariaObligatoriaGuard } from "@/features/advance/ui/CuentaBancariaObligatoriaGuard";
import { useMiCuentaBancaria } from "@/features/advance/model/useMiCuentaBancaria";
import { AnuncioQuincenaDialog } from "@/features/anuncios";
import { useLogout } from "@/features/auth";

export function AppLayout() {
  const location = useLocation();
  const { mutate: logout } = useLogout();
  const { data: cuenta } = useMiCuentaBancaria();

  return (
    <SidebarProvider
      // Bajo 1200px el sidebar arranca en íconos para dejar espacio al contenido
      // (si el usuario ya eligió, la cookie del sidebar manda).
      defaultOpen={typeof window === "undefined" || window.innerWidth >= 1200}
      className="h-svh max-h-svh overflow-hidden"
    >
      <AppSidebar />
      <SidebarInset className="relative min-w-0 h-svh max-h-svh flex flex-col overflow-hidden bg-background">
        <AppAnimatedBackground />
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between border-b border-primary/10 bg-shell/95 px-4 backdrop-blur-md">
          <SidebarTrigger />
          <div className="flex items-center gap-3">
            <NotificationPopover />
            <UserProfilePopover />
          </div>
        </header>
        <div
          className="relative z-10 flex-1 overflow-y-auto overflow-x-hidden px-4 py-5 sm:p-6 md:p-10 w-full min-w-0"
        >
          <Outlet />
        </div>
        <SupportFab contexto="app_empleado" />
        {/* Banco no habilitado: cambio de cuenta obligatorio antes de usar la app. */}
        <CuentaBancariaObligatoriaGuard onLogout={() => logout()} />
        <AnuncioQuincenaDialog habilitado={cuenta?.banco_habilitado === true} />
      </SidebarInset>
    </SidebarProvider>
  );
}
