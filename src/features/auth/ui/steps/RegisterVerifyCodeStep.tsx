import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Loader2, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { cn } from "@/lib/utils";
import { SupportLink } from "@/features/support";

interface RegisterVerifyCodeStepProps {
  /** Correo enmascarado al que se envió el código (p. ej. ju*****@empresa.com). */
  emailEnmascarado: string;
  /** Momento (ms) desde el que se puede pedir otro código. */
  reenviarDesde: number;
  isSubmitting: boolean;
  isResending: boolean;
  errorMessage?: string | null;
  onSubmit: (codigo: string) => void;
  onResend: () => void;
  onBack: () => void;
  /** Documento que escribió, para precargarlo si pide ayuda a soporte. */
  documentoSoporte?: string;
}

const LONGITUD = 6;

function useSegundosRestantes(hasta: number): number {
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    if (hasta <= Date.now()) return;
    const id = window.setInterval(() => setAhora(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [hasta]);
  return Math.max(0, Math.ceil((hasta - ahora) / 1000));
}

/**
 * Prueba de identidad para activar la cuenta: el código llega al correo que
 * registró la empresa. Con solo la cédula nadie puede tomar la cuenta de otro.
 */
export function RegisterVerifyCodeStep({
  emailEnmascarado,
  reenviarDesde,
  isSubmitting,
  isResending,
  errorMessage,
  onSubmit,
  onResend,
  onBack,
  documentoSoporte,
}: RegisterVerifyCodeStepProps) {
  const [codigo, setCodigo] = useState("");
  const segundos = useSegundosRestantes(reenviarDesde);
  const completo = codigo.length === LONGITUD;

  useEffect(() => {
    if (errorMessage) setCodigo("");
  }, [errorMessage]);

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (completo && !isSubmitting) onSubmit(codigo);
      }}
    >
      <div className="animate-stagger-up stagger-1 flex items-start gap-3 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-left">
        <MailCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
        <p className="text-sm leading-relaxed text-foreground">
          Enviamos un código de 6 dígitos a{" "}
          <span className="font-semibold">{emailEnmascarado || "tu correo"}</span>, el correo
          que registró tu empresa. Revisa también la carpeta de spam. Vence en 10 minutos.
        </p>
      </div>

      <div className="animate-stagger-up stagger-2 flex flex-col items-center gap-2">
        <InputOTP
          maxLength={LONGITUD}
          value={codigo}
          onChange={(v) => setCodigo(v.replace(/\D/g, ""))}
          inputMode="numeric"
          autoComplete="one-time-code"
          disabled={isSubmitting}
          autoFocus
          aria-label="Código de verificación"
        >
          <InputOTPGroup>
            {Array.from({ length: LONGITUD }, (_, i) => (
              <InputOTPSlot key={i} index={i} className="h-12 w-11 text-lg" />
            ))}
          </InputOTPGroup>
        </InputOTP>
        {errorMessage ? (
          <p role="alert" className="text-center text-sm font-medium text-destructive">
            {errorMessage}
          </p>
        ) : null}
      </div>

      <div className="animate-stagger-up stagger-3 text-center text-sm text-muted-foreground">
        ¿No te llegó?{" "}
        <button
          type="button"
          onClick={onResend}
          disabled={segundos > 0 || isResending || isSubmitting}
          className="font-medium text-primary underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:text-muted-foreground disabled:no-underline"
        >
          {isResending
            ? "Enviando..."
            : segundos > 0
              ? `Reenviar en ${segundos} s`
              : "Reenviar código"}
        </button>
      </div>

      <div className="animate-stagger-up stagger-3 rounded-xl border border-border bg-muted/30 px-4 py-3">
        <SupportLink
          contexto="activacion_codigo"
          pregunta="¿Reenviaste y sigue sin llegar, o ese correo ya no es tuyo?"
          label="Contacta a soporte"
          titulo="¿No te llega el código?"
          placeholder="Ej.: Pedí el código 2 veces y no me llega. Revisé spam. El correo que tiene mi empresa ya no lo uso."
          prefill={{ documento: documentoSoporte }}
        />
      </div>

      <div className="animate-stagger-up stagger-4 flex gap-3 pt-2">
        <Button
          type="button"
          variant="outline"
          onClick={onBack}
          disabled={isSubmitting}
          className="auth-secondary-btn h-11 flex-1 rounded-xl"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Volver
        </Button>
        <Button
          type="submit"
          disabled={!completo || isSubmitting}
          className={cn(
            "btn-login h-11 flex-1 rounded-xl bg-gradient-primary text-base font-semibold text-primary-foreground shadow-md",
            isSubmitting && "animate-pulse-glow",
          )}
        >
          {isSubmitting ? (
            <span className="flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              Verificando...
            </span>
          ) : (
            <>
              Continuar
              <ArrowRight className="btn-arrow ml-2 h-4 w-4" />
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
