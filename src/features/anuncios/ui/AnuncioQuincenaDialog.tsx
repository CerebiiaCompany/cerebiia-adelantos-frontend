import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { Link } from "react-router-dom";
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
} from "@/components/ui/dialog";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ROUTES } from "@/shared/config/routes";
import { buildWhatsAppSupportUrl } from "@/shared/config/supportContact";
import { useAnuncioUnaVez } from "../model/useAnuncioUnaVez";

const CLAVE_ANUNCIO = "quincena-hasta-el-20";
const IMAGEN_ANUNCIO = "/images/anuncio-quincena-hasta-el-20.jpg";

export interface AnuncioQuincenaDialogProps {
  /** false mientras haya algo más urgente en pantalla (p. ej. cambio de cuenta obligatorio). */
  habilitado: boolean;
}

/** Aviso "hasta el 20 puedes hacer tus adelantos": una sola vez por empleado. */
export function AnuncioQuincenaDialog({ habilitado }: AnuncioQuincenaDialogProps) {
  const { pendiente, marcarVisto, cerrar } = useAnuncioUnaVez(CLAVE_ANUNCIO);
  const [imagenLista, setImagenLista] = useState(false);

  // Se abre con la imagen ya descargada: nadie gasta su única vez en un recuadro vacío.
  useEffect(() => {
    if (!pendiente) return;
    const imagen = new Image();
    imagen.onload = () => setImagenLista(true);
    imagen.src = IMAGEN_ANUNCIO;
    return () => {
      imagen.onload = null;
    };
  }, [pendiente]);

  const abierto = pendiente && habilitado && imagenLista;

  // Cuenta como visto al mostrarse, aunque cierre la pestaña sin tocar la X.
  useEffect(() => {
    if (abierto) marcarVisto();
  }, [abierto, marcarVisto]);

  return (
    <Dialog open={abierto} onOpenChange={(open) => !open && cerrar()}>
      <DialogPortal>
        <DialogOverlay />
        <DialogPrimitive.Content className="fixed left-1/2 top-1/2 z-[100] aspect-square w-[min(92vw,86svh,36rem)] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-xl shadow-lg focus:outline-none">
          <DialogTitle className="sr-only">Tu quincena, cuando la necesites</DialogTitle>
          <DialogDescription className="sr-only">
            Pide tu adelanto de nómina en minutos con ZÜPA. Recuerda que hasta el 20
            puedes hacer tus adelantos.
          </DialogDescription>
          <img src={IMAGEN_ANUNCIO} alt="" className="h-full w-full" />
          {/* Zonas activas sobre los botones que ya vienen dibujados en la imagen. */}
          <Link
            to={ROUTES.employee.adelanto}
            onClick={cerrar}
            aria-label="Solicítalo hoy"
            className="absolute bottom-[2.5%] left-[6%] h-[9%] w-[40%] rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          />
          <a
            href={buildWhatsAppSupportUrl()}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Escribir por WhatsApp al 315 468 9544"
            className="absolute bottom-[2.5%] right-[5%] h-[9%] w-[37%] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          />
          <DialogClose className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white transition-colors hover:bg-black/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
            <X className="h-5 w-5" aria-hidden />
            <span className="sr-only">Cerrar</span>
          </DialogClose>
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  );
}
