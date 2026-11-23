import { PanelLeftClose } from "lucide-react";
import { APP_NAME, APP_TAGLINE } from "@/shared/config/brand";
import { useLocation } from "react-router-dom";
import { useEffect, useMemo } from "react";
import { useAuthAccess } from "@/features/auth";
import { useUnreadAuditoriaCambiosCount } from "@/features/auditoria-cambios";
import { useUnreadSoporteCount } from "@/features/soporte";
import { canAccessModule } from "@/shared/config/moduleAccess";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
  useSidebarLayout,
} from "@/components/ui/sidebar";
import { AppTooltip } from "@/components/ui/app-tooltip";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SidebarNavLink } from "@/components/sidebar/SidebarNavLink";
import { SidebarLogoutButton } from "@/components/sidebar/SidebarLogoutButton";
import { EMPLOYEE_SIDEBAR_ITEMS, type SidebarNavItemConfig } from "@/components/sidebar/sidebarNavConfig";

type AppSidebarProps = {
  brandSubtitle?: string;
  navItems?: SidebarNavItemConfig[];
  sectionLabel?: string;
};

export function AppSidebar({
  brandSubtitle = "Empleado",
  navItems = EMPLOYEE_SIDEBAR_ITEMS,
  sectionLabel = "Principal",
}: AppSidebarProps = {}) {
  return (
    <Sidebar collapsible="icon" className="app-sidebar border-r-0">
      <AppSidebarContent
        brandSubtitle={brandSubtitle}
        navItems={navItems}
        sectionLabel={sectionLabel}
      />
    </Sidebar>
  );
}

function AppSidebarContent({
  brandSubtitle,
  navItems,
  sectionLabel,
}: Required<AppSidebarProps>) {
  const { state, isMobile, openMobile, setOpenMobile, setOpen } = useSidebar();
  const layout = useSidebarLayout();
  const { appRole } = useAuthAccess();
  const unreadSoporteCount = useUnreadSoporteCount();
  const unreadAuditoriaCount = useUnreadAuditoriaCambiosCount(
    appRole === "employer",
  );
  const isDrawer = layout === "drawer";
  const collapsed = layout === "panel" && state === "collapsed";
  const location = useLocation();

  // Auto-cierre del sidebar cuando el usuario hace scroll en el contenido
  useEffect(() => {
    if (!openMobile) return;

    const handleScroll = () => {
      setOpenMobile(false);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    document.addEventListener("scroll", handleScroll, { capture: true, passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      document.removeEventListener("scroll", handleScroll, { capture: true });
    };
  }, [openMobile, setOpenMobile]);

  const visibleNavItems = useMemo(
    () =>
      navItems.filter(
        (item) => appRole && canAccessModule(appRole, item.moduleId),
      ),
    [appRole, navItems],
  );

  return (
    <>
      {layout === "panel" && <SidebarRail />}
      <SidebarHeader className="shrink-0 px-4 pb-0 pt-5">
        <div
          className={cn(
            "flex items-center",
            collapsed ? "justify-center px-0" : "gap-3 px-1.5",
            isDrawer && "justify-between",
          )}
        >
          <div className="flex min-w-0 items-center gap-3">
            {collapsed && !isDrawer ? (
              <img src="/favicon.png" alt={APP_NAME} className="h-10 w-10 rounded-xl" />
            ) : (
              <>
                {/* El logo oficial comparte el azul noche del sidebar: solo se ve el wordmark lima. */}
                <img src="/zupa-logo.png" alt={APP_NAME} className="-ml-2 h-14 w-auto" />
                <span className="app-sidebar-role">{brandSubtitle}</span>
              </>
            )}
          </div>
          {isDrawer && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Cerrar menú"
              className="h-9 w-9 shrink-0 rounded-lg text-brand-lavender hover:bg-white/10 hover:text-white"
              onClick={() => setOpenMobile(false)}
            >
              <PanelLeftClose className="h-5 w-5" strokeWidth={2.25} />
            </Button>
          )}
        </div>
        <div className="app-sidebar-header-divider mx-2 mt-5" aria-hidden />
      </SidebarHeader>

      <SidebarContent
        className={cn(
          "min-h-0 flex-1 pt-4",
          collapsed ? "!overflow-visible px-2.5" : "px-4",
        )}
      >
        <SidebarGroup className="gap-2">
          <SidebarGroupContent>
            <SidebarMenu className={cn("gap-1", collapsed && "items-center")}>
              {visibleNavItems.map((item) => {
                const isActive = Boolean(
                  location.pathname === item.url ||
                    (!item.end && location.pathname.startsWith(item.url)),
                );
                const badgeCount =
                  item.moduleId === "employee.soportes"
                    ? unreadSoporteCount
                    : item.moduleId === "employer.auditorias"
                      ? unreadAuditoriaCount
                      : 0;
                const badgeLabel =
                  item.moduleId === "employee.soportes"
                    ? unreadSoporteCount > 1
                      ? `${unreadSoporteCount} respuestas nuevas de soporte`
                      : "Nueva respuesta de soporte"
                    : item.moduleId === "employer.auditorias"
                      ? unreadAuditoriaCount > 1
                        ? `${unreadAuditoriaCount} cambios de datos sin revisar`
                        : "Hay cambios de datos sin revisar"
                      : undefined;

                return (
                  <SidebarMenuItem
                    key={item.title}
                    className={cn(collapsed && "flex w-full justify-center")}
                  >
                    {item.tooltip && !isMobile ? (
                      <AppTooltip
                        text={item.tooltip}
                        side={collapsed ? "right" : "bottom"}
                        align="center"
                        sideOffset={collapsed ? 12 : 8}
                      >
                        <SidebarMenuButton
                          asChild
                          isActive={isActive}
                          className={cn(
                            "sidebar-menu-link h-auto p-0 hover:bg-transparent data-[active=true]:bg-transparent",
                            collapsed && "sidebar-menu-link--collapsed",
                          )}
                        >
                          <SidebarNavLink
                            item={item}
                            collapsed={collapsed}
                            badgeCount={badgeCount}
                            badgeLabel={badgeLabel}
                          />
                        </SidebarMenuButton>
                      </AppTooltip>
                    ) : (
                      <SidebarMenuButton
                        asChild
                        isActive={isActive}
                        tooltip={collapsed && !item.tooltip ? item.title : undefined}
                        className={cn(
                          "sidebar-menu-link h-auto p-0 hover:bg-transparent data-[active=true]:bg-transparent",
                          collapsed && "sidebar-menu-link--collapsed",
                        )}
                      >
                        <SidebarNavLink
                          item={item}
                          collapsed={collapsed}
                          badgeCount={badgeCount}
                          badgeLabel={badgeLabel}
                        />
                      </SidebarMenuButton>
                    )}
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter
        className={cn(
          "app-sidebar-footer sticky bottom-0 z-10 px-4 pb-5 pt-4",
        )}
      >
        {!collapsed && <p className="app-sidebar-tagline">{APP_TAGLINE}</p>}
        <SidebarMenu className={cn("gap-1", collapsed && "items-center")}>
          <SidebarLogoutButton collapsed={collapsed} />
        </SidebarMenu>
      </SidebarFooter>
    </>
  );
}
