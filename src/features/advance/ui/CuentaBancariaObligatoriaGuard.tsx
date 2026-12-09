import { useEffect } from "react";
import { isEmpleadoSession } from "@/shared/api";
import { useAuth } from "@/features/auth";
import { useMiCuentaBancaria } from "../model/useMiCuentaBancaria";
import { CambiarCuentaBancariaDialog } from "./CambiarCuentaBancariaDialog";

export interface CuentaBancariaObligatoriaGuardProps {
  onLogout: () => void;
}

/**
 * Bloqueo global del empleado: si su banco registrado no está habilitado para
 * dispersión (p. ej. clientes registrados antes del lanzamiento), apenas entra
 * se le exige cambiar banco y número de cuenta. No se puede cerrar hasta
 * guardar una cuenta válida; la única alternativa es cerrar sesión.
 */
export function CuentaBancariaObligatoriaGuard({ onLogout }: CuentaBancariaObligatoriaGuardProps) {
  const { data: cuenta } = useMiCuentaBancaria();
  const { session, login } = useAuth();
  const bloqueado = cuenta?.banco_habilitado === false;

  // La sesión guarda la cuenta del momento del login y de ahí la leen el perfil,
  // la confirmación y el recibo. Si la cuenta real (backend) cambió, se sincroniza
  // para no mostrar el banco anterior.
  useEffect(() => {
    if (!cuenta || !session || !isEmpleadoSession(session)) return;
    const empleado = session.empleado;
    const desactualizada =
      empleado.banco_nombre !== cuenta.banco_nombre ||
      empleado.banco !== cuenta.banco_nombre ||
      empleado.numero_cuenta !== cuenta.numero_cuenta ||
      empleado.tipo_cuenta !== cuenta.tipo_cuenta;
    if (!desactualizada) return;

    login({
      ...session,
      empleado: {
        ...empleado,
        banco: cuenta.banco_nombre,
        banco_nombre: cuenta.banco_nombre,
        numero_cuenta: cuenta.numero_cuenta,
        tipo_cuenta: cuenta.tipo_cuenta,
      },
    });
  }, [cuenta, session, login]);

  return (
    <CambiarCuentaBancariaDialog
      open={bloqueado}
      onOpenChange={() => undefined}
      cuentaActual={cuenta}
      obligatorio
      onLogout={onLogout}
    />
  );
}
