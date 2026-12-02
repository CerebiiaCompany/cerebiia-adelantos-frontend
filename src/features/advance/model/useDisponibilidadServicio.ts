import { useQuery } from "@tanstack/react-query";
import { adelantosEndpoints, isEmpleadoSession } from "@/shared/api";
import { env } from "@/shared/config/env";
import { useAuth } from "@/features/auth";

export const DISPONIBILIDAD_SERVICIO_QUERY_KEY = [
  "adelantos",
  "mi-disponibilidad",
] as const;

/**
 * Si el empleado puede pedir adelantos hoy según el estado de su empresa
 * (suspendida o en mora con Cerebiia). Ante un error de red no bloquea: el
 * backend vuelve a validar al crear la solicitud.
 */
export function useDisponibilidadServicio() {
  const { session } = useAuth();
  const isEmpleado = session ? isEmpleadoSession(session) : false;

  return useQuery({
    queryKey: DISPONIBILIDAD_SERVICIO_QUERY_KEY,
    queryFn: () => adelantosEndpoints.miDisponibilidad(),
    enabled: Boolean(env.apiUrl) && isEmpleado,
    staleTime: 60_000,
    refetchOnWindowFocus: true,
  });
}
