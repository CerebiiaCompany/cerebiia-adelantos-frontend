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
  const bloqueado = cuenta?.banco_habilitado === false;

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
