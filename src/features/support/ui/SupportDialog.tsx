import { useEffect, useId, useState } from "react";
import { CheckCircle2, Loader2, Mail, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ApiError } from "@/shared/api/errors";
import { authStorage } from "@/shared/api/authStorage";
import type { ContextoIncidencia } from "@/shared/api/types";
import { buildWhatsAppSupportUrl, getSupportEmail } from "@/shared/config/supportContact";
import { useReportarIncidencia } from "../model/useReportarIncidencia";

const MIN_MENSAJE = 10;
const MAX_MENSAJE = 2000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface SupportPrefill {
  nombre?: string;
  correo?: string;
  telefono?: string;
  documento?: string;
}

export interface SupportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contexto: ContextoIncidencia;
  /** Título según la situación, p. ej. "¿No te llegó el código?". */
  titulo?: string;
  /** Texto de ejemplo del mensaje. */
  placeholder?: string;
  /** Datos que ya conocemos (p. ej. el documento que escribió en la activación). */
  prefill?: SupportPrefill;
}

type Enviado = { radicado: string; respuestaA: string };

function errorDe(err: unknown): { mensaje: string; campo?: string; sinServicio?: boolean } {
  if (err instanceof ApiError) {
    const body = (err.body ?? {}) as Record<string, unknown>;
    if (body.codigo === "soporte_no_disponible" || body.codigo === "demasiadas_incidencias") {
      return { mensaje: String(body.detail ?? err.message), sinServicio: true };
    }
    if (err.status === 429) {
      return {
        mensaje: "Enviaste varios mensajes seguidos. Escríbenos directamente:",
        sinServicio: true,
      };
    }
    if (err.status === 0) return { mensaje: err.message, sinServicio: true };
    return {
      mensaje: String(body.detail ?? err.message),
      campo: typeof body.campo === "string" ? body.campo : undefined,
    };
  }
  return { mensaje: "No pudimos enviar tu mensaje. Intenta de nuevo.", sinServicio: true };
}

/**
 * "Contactar a soporte": la persona escribe qué pasó y el mensaje llega al correo de
 * soporte. Con sesión iniciada, el backend adjunta sus datos; sin sesión pide un
 * correo o celular para poder responderle.
 */
export function SupportDialog({
  open,
  onOpenChange,
  contexto,
  titulo = "Contactar a soporte",
  placeholder = "Cuéntanos qué pasó: qué intentabas hacer y qué mensaje te apareció.",
  prefill,
}: SupportDialogProps) {
  const ids = useId();
  const { mutate, isPending, reset } = useReportarIncidencia();
  const [conSesion, setConSesion] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [nombre, setNombre] = useState("");
  const [correo, setCorreo] = useState("");
  const [telefono, setTelefono] = useState("");
  const [trampa, setTrampa] = useState("");
  const [error, setError] = useState<{ mensaje: string; campo?: string; sinServicio?: boolean } | null>(
    null,
  );
  const [enviado, setEnviado] = useState<Enviado | null>(null);
  const correoSoporte = getSupportEmail();
  const whatsapp = buildWhatsAppSupportUrl();

  // Al abrir: estado limpio y datos conocidos.
  useEffect(() => {
    if (!open) return;
    setConSesion(authStorage.get() !== null);
    setMensaje("");
    setNombre(prefill?.nombre ?? "");
    setCorreo(prefill?.correo ?? "");
    setTelefono(prefill?.telefono ?? "");
    setTrampa("");
    setError(null);
    setEnviado(null);
    reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const pideContacto = !conSesion || error?.campo === "correo";
  const texto = mensaje.trim();

  function validar(): string | null {
    if (texto.length < MIN_MENSAJE) return `Cuéntanos un poco más (mínimo ${MIN_MENSAJE} caracteres).`;
    if (pideContacto) {
      if (!correo.trim() && !telefono.trim()) return "Déjanos un correo o un celular para responderte.";
      if (correo.trim() && !EMAIL_RE.test(correo.trim())) return "Revisa el correo: no parece válido.";
      if (telefono.trim() && !/^[0-9+()\s-]{7,20}$/.test(telefono.trim()))
        return "Revisa el celular: solo números.";
    }
    return null;
  }

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    // El diálogo se monta en un portal, pero en React el submit sube al <form> que lo abrió.
    e.stopPropagation();
    if (isPending) return;
    const problema = validar();
    if (problema) {
      setError({ mensaje: problema });
      return;
    }
    setError(null);
    mutate(
      {
        contexto,
        mensaje: texto,
        nombre: nombre.trim() || undefined,
        correo: correo.trim() || undefined,
        telefono: telefono.trim() || undefined,
        documento: prefill?.documento?.trim() || undefined,
        pagina: window.location.pathname,
        sitio_web: trampa,
      },
      {
        onSuccess: (res) => {
          setEnviado({
            radicado: res.radicado,
            respuestaA:
              correo.trim() || telefono.trim() || (conSesion ? "el correo de tu cuenta" : ""),
          });
        },
        onError: (err) => setError(errorDe(err)),
      },
    );
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !isPending && onOpenChange(v)}>
      <DialogContent className="max-w-md rounded-xl">
        {enviado ? (
          <div className="space-y-4 py-2 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
            <DialogHeader className="space-y-2 sm:text-center">
              <DialogTitle>Recibimos tu mensaje</DialogTitle>
              <DialogDescription>
                El equipo de soporte ya lo tiene.
                {enviado.respuestaA ? (
                  <>
                    {" "}
                    Te responderemos a <strong className="text-foreground">{enviado.respuestaA}</strong>.
                  </>
                ) : null}
              </DialogDescription>
            </DialogHeader>
            <div className="rounded-xl border border-primary/20 bg-primary/5 px-4 py-3">
              <p className="text-xs text-muted-foreground">Número de caso</p>
              <p className="font-mono text-lg font-bold tracking-wider text-foreground">
                {enviado.radicado}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Guárdalo por si necesitas hacer seguimiento.
              </p>
            </div>
            <Button className="w-full rounded-xl" onClick={() => onOpenChange(false)}>
              Listo
            </Button>
          </div>
        ) : (
          <form onSubmit={enviar} className="space-y-4" noValidate>
            <DialogHeader>
              <DialogTitle>{titulo}</DialogTitle>
              <DialogDescription>
                Escríbenos qué pasó y le llegará al equipo de soporte. Te respondemos lo antes
                posible.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-1.5">
              <Label htmlFor={`${ids}-mensaje`}>¿Qué pasó?</Label>
              <Textarea
                id={`${ids}-mensaje`}
                value={mensaje}
                onChange={(e) => setMensaje(e.target.value.slice(0, MAX_MENSAJE))}
                placeholder={placeholder}
                rows={5}
                autoFocus
                disabled={isPending}
                aria-invalid={error?.campo === "mensaje" || undefined}
              />
              <p className="text-right text-xs text-muted-foreground">
                {mensaje.length}/{MAX_MENSAJE}
              </p>
            </div>

            {pideContacto ? (
              <div className="space-y-3 rounded-xl border border-border bg-muted/30 p-3">
                <p className="text-xs text-muted-foreground">
                  ¿Cómo te respondemos? Déjanos al menos un correo o un celular.
                </p>
                <div className="space-y-1.5">
                  <Label htmlFor={`${ids}-nombre`}>Nombre</Label>
                  <Input
                    id={`${ids}-nombre`}
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value.slice(0, 120))}
                    autoComplete="name"
                    disabled={isPending}
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor={`${ids}-correo`}>Correo</Label>
                    <Input
                      id={`${ids}-correo`}
                      type="email"
                      value={correo}
                      onChange={(e) => setCorreo(e.target.value.slice(0, 254))}
                      autoComplete="email"
                      disabled={isPending}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor={`${ids}-telefono`}>Celular</Label>
                    <Input
                      id={`${ids}-telefono`}
                      type="tel"
                      inputMode="tel"
                      value={telefono}
                      onChange={(e) => setTelefono(e.target.value.slice(0, 20))}
                      autoComplete="tel"
                      disabled={isPending}
                    />
                  </div>
                </div>
              </div>
            ) : null}

            {/* Campo trampa: invisible para personas; si se llena, lo envió un robot. */}
            <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
              <label>
                Sitio web
                <input
                  tabIndex={-1}
                  autoComplete="off"
                  value={trampa}
                  onChange={(e) => setTrampa(e.target.value)}
                />
              </label>
            </div>

            {error ? (
              <div role="alert" className="space-y-2 rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-sm text-destructive">
                <p>{error.mensaje}</p>
                {error.sinServicio ? (
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-foreground">
                    <a
                      href={`mailto:${correoSoporte}`}
                      className="inline-flex items-center gap-1 font-medium text-primary underline-offset-4 hover:underline"
                    >
                      <Mail className="h-4 w-4" />
                      {correoSoporte}
                    </a>
                    {whatsapp ? (
                      <a
                        href={whatsapp}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-primary underline-offset-4 hover:underline"
                      >
                        Escribir por WhatsApp
                      </a>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}

            <DialogFooter className="gap-2 sm:gap-2">
              <Button
                type="button"
                variant="outline"
                className="rounded-xl"
                onClick={() => onOpenChange(false)}
                disabled={isPending}
              >
                Cancelar
              </Button>
              <Button type="submit" className="rounded-xl" disabled={isPending}>
                {isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Enviando...
                  </>
                ) : (
                  <>
                    <Send className="mr-2 h-4 w-4" />
                    Enviar a soporte
                  </>
                )}
              </Button>
            </DialogFooter>

            <p className="text-center text-xs text-muted-foreground">
              También puedes escribirnos a{" "}
              <a href={`mailto:${correoSoporte}`} className="font-medium text-primary hover:underline">
                {correoSoporte}
              </a>
            </p>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
