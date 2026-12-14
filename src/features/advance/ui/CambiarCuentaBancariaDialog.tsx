import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, MailCheck, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ProfilePasswordInput } from "@/components/header/profile/ProfilePasswordInput";
import { cn } from "@/lib/utils";
import { ApiError } from "@/shared/api";
import { SupportLink } from "@/features/support";
import type {
  CambiarCuentaBancariaPropiaRequest,
  CuentaBancariaPropiaDTO,
} from "@/shared/api/types";
import { EMPLEADO_ACCOUNT_TYPE_OPTIONS } from "@/shared/constants/empleadoFormCatalogs";
import {
  cambiarCuentaBancariaSchema,
  type CambiarCuentaBancariaFormInput,
  type CambiarCuentaBancariaFormValues,
} from "@/shared/validations";
import {
  useBancosHabilitados,
  useCambiarMiCuentaBancaria,
  useSolicitarCodigoCambioCuenta,
} from "../model/useMiCuentaBancaria";

export interface CambiarCuentaBancariaDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cuentaActual?: CuentaBancariaPropiaDTO;
  /**
   * Obligatorio: el banco registrado está deshabilitado. El diálogo no se puede
   * cerrar (sin X, Esc ni clic afuera) hasta guardar una cuenta válida; la única
   * salida es cerrar sesión.
   */
  obligatorio?: boolean;
  onLogout?: () => void;
}

/**
 * El empleado cambia su banco, tipo y número de cuenta confirmando con su
 * contraseña y con un código que llega a su correo (quien conozca la contraseña
 * igual necesita ese correo). El backend audita el cambio y notifica a la empresa.
 */
export function CambiarCuentaBancariaDialog({
  open,
  onOpenChange,
  cuentaActual,
  obligatorio = false,
  onLogout,
}: CambiarCuentaBancariaDialogProps) {
  const [showPassword, setShowPassword] = useState(false);
  const bancos = useBancosHabilitados(open);
  const { mutate, isPending } = useCambiarMiCuentaBancaria();
  const solicitarCodigo = useSolicitarCodigoCambioCuenta();
  const [codigoEnviadoA, setCodigoEnviadoA] = useState<string | null>(null);
  const [reenviarDesde, setReenviarDesde] = useState(0);
  const [ahora, setAhora] = useState(() => Date.now());
  const segundosReenvio = Math.max(0, Math.ceil((reenviarDesde - ahora) / 1000));

  useEffect(() => {
    if (reenviarDesde <= Date.now()) return;
    const id = window.setInterval(() => setAhora(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [reenviarDesde]);

  function pedirCodigo() {
    solicitarCodigo.mutate(undefined, {
      onSuccess: (enviado) => {
        setCodigoEnviadoA(enviado.email_enmascarado);
        setAhora(Date.now());
        setReenviarDesde(Date.now() + enviado.reenviar_en_segundos * 1000);
        form.clearErrors("codigo");
      },
      onError: (error) => {
        if (error instanceof ApiError && error.status === 429) {
          setAhora(Date.now());
          setReenviarDesde(Date.now() + (error.retryAfterSeconds ?? 60) * 1000);
        }
        toast.error(
          error instanceof ApiError ? error.message : "No pudimos enviar el código. Inténtalo de nuevo.",
        );
      },
    });
  }

  const form = useForm<CambiarCuentaBancariaFormInput, unknown, CambiarCuentaBancariaFormValues>({
    resolver: zodResolver(cambiarCuentaBancariaSchema),
    defaultValues: {
      banco_id: "",
      tipo_cuenta: "ahorros",
      numero_cuenta: "",
      password: "",
      codigo: "",
    },
  });

  useEffect(() => {
    if (!open) return;
    const bancoActualHabilitado = cuentaActual?.banco_habilitado !== false;
    form.reset({
      // Si el banco actual está deshabilitado, obligar a elegir uno nuevo.
      banco_id: bancoActualHabilitado ? (cuentaActual?.banco_id ?? "") : "",
      tipo_cuenta: cuentaActual?.tipo_cuenta === "corriente" ? "corriente" : "ahorros",
      numero_cuenta: "",
      password: "",
      codigo: "",
    });
    setShowPassword(false);
    setCodigoEnviadoA(null);
  }, [open, cuentaActual, form]);

  function onSubmit(values: CambiarCuentaBancariaFormValues) {
    // El schema ya garantiza todos los campos (TS no strict los infiere opcionales).
    mutate(values as CambiarCuentaBancariaPropiaRequest, {
      onSuccess: (cuenta) => {
        toast.success("Cuenta actualizada", {
          description: `Tus adelantos se enviarán a ${cuenta.banco_nombre}. Tu empresa fue notificada.`,
        });
        onOpenChange(false);
      },
      onError: (error) => {
        const body = error instanceof ApiError ? (error.body as Record<string, unknown>) : null;
        if (body?.codigo === "password_incorrecta") {
          form.setError("password", { message: "La contraseña no es correcta" });
          return;
        }
        if (typeof body?.codigo === "string" && body.codigo.startsWith("codigo_")) {
          form.setError("codigo", { message: error.message });
          return;
        }
        if (body?.codigo === "banco_no_habilitado") {
          form.setError("banco_id", { message: error.message });
          void bancos.refetch();
          return;
        }
        toast.error(
          error instanceof ApiError ? error.message : "No pudimos actualizar tu cuenta. Inténtalo de nuevo.",
        );
      },
    });
  }

  const sinBancos = !bancos.isLoading && !bancos.isError && (bancos.data?.length ?? 0) === 0;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => !isPending && !obligatorio && onOpenChange(next)}
    >
      <DialogContent
        className={cn("max-w-md rounded-xl", obligatorio && "[&>button:last-child]:hidden")}
        onEscapeKeyDown={(e) => obligatorio && e.preventDefault()}
        onPointerDownOutside={(e) => obligatorio && e.preventDefault()}
        onInteractOutside={(e) => obligatorio && e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle className="font-display">
            {obligatorio ? "Actualiza tu cuenta bancaria para continuar" : "Actualizar cuenta bancaria"}
          </DialogTitle>
          <DialogDescription>
            {cuentaActual?.banco_habilitado === false
              ? `${cuentaActual.banco_nombre} ya no está habilitado para recibir adelantos. Registra una cuenta en un banco habilitado.`
              : "Tus adelantos se enviarán a esta cuenta."}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="banco_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Banco o plataforma</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    value={field.value || undefined}
                    disabled={isPending || bancos.isLoading || bancos.isError || sinBancos}
                  >
                    <FormControl>
                      <SelectTrigger className="rounded-xl">
                        <SelectValue
                          placeholder={
                            bancos.isLoading
                              ? "Cargando bancos..."
                              : bancos.isError
                                ? "Error al cargar bancos"
                                : sinBancos
                                  ? "Sin bancos disponibles"
                                  : "Selecciona el banco"
                          }
                        />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {bancos.data?.map((banco) => (
                        <SelectItem key={banco.id} value={banco.id}>
                          {banco.nombre}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="tipo_cuenta"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tipo de cuenta</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value} disabled={isPending}>
                    <FormControl>
                      <SelectTrigger className="rounded-xl">
                        <SelectValue placeholder="Selecciona el tipo" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {EMPLEADO_ACCOUNT_TYPE_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="numero_cuenta"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Número de cuenta</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      inputMode="numeric"
                      autoComplete="off"
                      placeholder="Solo números"
                      className="rounded-xl"
                      disabled={isPending}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Confirma con tu contraseña</FormLabel>
                  <FormControl>
                    <ProfilePasswordInput
                      {...field}
                      autoComplete="current-password"
                      show={showPassword}
                      onToggleShow={() => setShowPassword((v) => !v)}
                      toggleLabel={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                      disabled={isPending}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="codigo"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Código enviado a tu correo</FormLabel>
                  <div className="flex gap-2">
                    <FormControl>
                      <Input
                        {...field}
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        placeholder="6 dígitos"
                        className="rounded-xl tracking-widest"
                        disabled={isPending}
                      />
                    </FormControl>
                    <Button
                      type="button"
                      variant="outline"
                      className="shrink-0 rounded-xl"
                      onClick={pedirCodigo}
                      disabled={isPending || solicitarCodigo.isPending || segundosReenvio > 0}
                    >
                      {solicitarCodigo.isPending ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <MailCheck className="mr-2 h-4 w-4" />
                      )}
                      {segundosReenvio > 0
                        ? `Reenviar en ${segundosReenvio} s`
                        : codigoEnviadoA
                          ? "Reenviar"
                          : "Enviar código"}
                    </Button>
                  </div>
                  {codigoEnviadoA ? (
                    <p className="text-xs text-muted-foreground">
                      Lo enviamos a {codigoEnviadoA}. Vence en 10 minutos.
                    </p>
                  ) : null}
                  <FormMessage />
                  {codigoEnviadoA ? (
                    <SupportLink
                      className="text-left text-xs"
                      contexto="cuenta_bancaria"
                      pregunta="¿No te llega el código?"
                      titulo="No me llega el código para cambiar mi cuenta"
                    />
                  ) : null}
                </FormItem>
              )}
            />

            <p className="flex items-start gap-2 text-xs text-muted-foreground">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              Por seguridad, este cambio queda registrado en tu historial y se notifica a tu
              empresa.
            </p>

            <DialogFooter>
              {obligatorio ? (
                onLogout ? (
                  <Button type="button" variant="outline" onClick={onLogout} disabled={isPending}>
                    Cerrar sesión
                  </Button>
                ) : null
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  disabled={isPending}
                >
                  Cancelar
                </Button>
              )}
              <Button type="submit" disabled={isPending || sinBancos}>
                {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Guardar cuenta
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
