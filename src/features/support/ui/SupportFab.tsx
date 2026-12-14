import { useState } from "react";
import { LifeBuoy, Mail, MessageCircle } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { ContextoIncidencia } from "@/shared/api/types";
import { buildWhatsAppSupportUrl } from "@/shared/config/supportContact";
import { SupportDialog } from "./SupportDialog";

interface SupportFabProps {
  contexto: ContextoIncidencia;
  className?: string;
}

/** Botón flotante de ayuda dentro de la app: escribir a soporte o abrir WhatsApp. */
export function SupportFab({ contexto, className }: SupportFabProps) {
  const [open, setOpen] = useState(false);
  const whatsapp = buildWhatsAppSupportUrl();

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label="Ayuda y soporte"
            className={cn(
              "fixed bottom-5 right-5 z-40 inline-flex h-14 items-center gap-2 rounded-full px-5",
              "bg-gradient-primary text-primary-foreground shadow-lg shadow-primary/25",
              "transition-transform duration-200 ease-out hover:scale-105 hover:shadow-xl active:scale-95",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-2",
              "motion-safe:animate-fade-in",
              className,
            )}
          >
            <LifeBuoy className="h-5 w-5" aria-hidden />
            <span className="hidden text-sm font-semibold sm:inline">¿Necesitas ayuda?</span>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="end" className="w-64 rounded-xl">
          <DropdownMenuLabel>Soporte ZÜPA</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem className="cursor-pointer gap-2 py-2.5" onSelect={() => setOpen(true)}>
            <Mail className="h-4 w-4 text-primary" />
            <div>
              <p className="font-medium">Reportar un problema</p>
              <p className="text-xs text-muted-foreground">Te respondemos por correo</p>
            </div>
          </DropdownMenuItem>
          {whatsapp ? (
            <DropdownMenuItem asChild className="cursor-pointer gap-2 py-2.5">
              <a href={whatsapp} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="h-4 w-4 text-[#25D366]" />
                <div>
                  <p className="font-medium">Escribir por WhatsApp</p>
                  <p className="text-xs text-muted-foreground">Línea de soporte</p>
                </div>
              </a>
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
      <SupportDialog open={open} onOpenChange={setOpen} contexto={contexto} />
    </>
  );
}
