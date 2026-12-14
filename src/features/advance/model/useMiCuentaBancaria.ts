import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isEmpleadoSession } from "@/shared/api";
import { empleadosEndpoints } from "@/shared/api/endpoints";
import type { CambiarCuentaBancariaPropiaRequest } from "@/shared/api/types";
import { env } from "@/shared/config/env";
import { useAuth } from "@/features/auth";
import { EMPLEADO_ME_QUERY_KEY } from "./useEmpleadoMe";

export const MI_CUENTA_BANCARIA_QUERY_KEY = ["empleados", "me", "cuenta-bancaria"] as const;
const BANCOS_HABILITADOS_QUERY_KEY = ["empleados", "bancos"] as const;

/** Id del empleado en sesión: separa el caché entre empleados del mismo navegador. */
function useEmpleadoSessionId(): string | null {
  const { session } = useAuth();
  return session && isEmpleadoSession(session) ? String(session.empleado.id) : null;
}

/** Cuenta a la que se dispersan los adelantos, con el estado del banco. */
export function useMiCuentaBancaria() {
  const empleadoId = useEmpleadoSessionId();

  return useQuery({
    queryKey: [...MI_CUENTA_BANCARIA_QUERY_KEY, empleadoId],
    queryFn: () => empleadosEndpoints.miCuentaBancaria(),
    enabled: Boolean(env.apiUrl) && Boolean(empleadoId),
    staleTime: 30_000,
    // Si el admin deshabilita el banco con la sesión abierta, el bloqueo aparece solo.
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  });
}

/** Bancos habilitados para recibir pagos (el backend ya excluye los deshabilitados). */
export function useBancosHabilitados(enabled = true) {
  return useQuery({
    queryKey: BANCOS_HABILITADOS_QUERY_KEY,
    queryFn: () => empleadosEndpoints.listBancos(),
    enabled: Boolean(env.apiUrl) && enabled,
    staleTime: 5 * 60_000,
    select: (bancos) =>
      [...bancos].sort((a, b) => a.nombre.localeCompare(b.nombre, "es")),
  });
}

/** Envía al correo del empleado el código que autoriza el cambio de cuenta. */
export function useSolicitarCodigoCambioCuenta() {
  return useMutation({
    mutationFn: () => empleadosEndpoints.solicitarCodigoCambioCuenta(),
  });
}

/** Cambio de banco/cuenta confirmado con contraseña y código (queda en la auditoría). */
export function useCambiarMiCuentaBancaria() {
  const queryClient = useQueryClient();
  const empleadoId = useEmpleadoSessionId();

  return useMutation({
    mutationFn: (data: CambiarCuentaBancariaPropiaRequest) =>
      empleadosEndpoints.cambiarMiCuentaBancaria(data),
    onSuccess: (cuenta) => {
      queryClient.setQueryData([...MI_CUENTA_BANCARIA_QUERY_KEY, empleadoId], cuenta);
      void queryClient.invalidateQueries({ queryKey: EMPLEADO_ME_QUERY_KEY });
    },
  });
}
