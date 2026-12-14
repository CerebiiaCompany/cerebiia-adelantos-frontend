import { useState } from "react";
import { LifeBuoy } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ContextoIncidencia } from "@/shared/api/types";
import { SupportDialog, type SupportPrefill } from "./SupportDialog";

interface SupportLinkProps {
  contexto: ContextoIncidencia;
  /** Texto antes del enlace, p. ej. "¿Tienes problemas?". */
  pregunta?: string;
  /** Texto del enlace. */
  label?: string;
  titulo?: string;
  placeholder?: string;
  prefill?: SupportPrefill;
  className?: string;
}

/** "¿Tienes problemas? Contacta a soporte": abre el formulario de soporte. */
export function SupportLink({
  contexto,
  pregunta = "¿Tienes problemas?",
  label = "Contacta a soporte",
  titulo,
  placeholder,
  prefill,
  className,
}: SupportLinkProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <p className={cn("text-center text-sm text-muted-foreground", className)}>
        {pregunta}{" "}
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1 font-medium text-primary underline-offset-4 hover:underline"
        >
          <LifeBuoy className="h-3.5 w-3.5" aria-hidden />
          {label}
        </button>
      </p>
      <SupportDialog
        open={open}
        onOpenChange={setOpen}
        contexto={contexto}
        titulo={titulo}
        placeholder={placeholder}
        prefill={prefill}
      />
    </>
  );
}
