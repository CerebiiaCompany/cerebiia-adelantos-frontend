import { useCallback, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isEmpleadoSession } from "@/shared/api";
import { empleadosEndpoints } from "@/shared/api/endpoints";
import type { AnunciosPendientesDTO } from "@/shared/api/types";
import { env } from "@/shared/config/env";
import { useAuth } from "@/features/auth";

export const ANUNCIOS_PENDIENTES_QUERY_KEY = ["empleados", "me", "anuncios"] as const;

/**
 * Anuncio que cada empleado ve una sola vez. El "ya lo vio" vive en el backend,
 * así no se repite al cambiar de dispositivo. Si la consulta falla no se muestra
 * nada: queda pendiente para el próximo ingreso.
 */
export function useAnuncioUnaVez(clave: string) {
  const { session } = useAuth();
  const queryClient = useQueryClient();
  const empleadoId =
    session && isEmpleadoSession(session) ? String(session.empleado.id) : null;
  const queryKey = [...ANUNCIOS_PENDIENTES_QUERY_KEY, empleadoId];
  const [cerradoPara, setCerradoPara] = useState<string | null>(null);

  const { data } = useQuery({
    queryKey,
    queryFn: () => empleadosEndpoints.anunciosPendientes(),
    enabled: Boolean(env.apiUrl) && Boolean(empleadoId),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const { mutate } = useMutation({
    mutationFn: () => empleadosEndpoints.marcarAnuncioVisto(clave),
    retry: 3,
  });

  /** Registra que el anuncio se mostró (no lo cierra). */
  const marcarVisto = useCallback(() => mutate(), [mutate]);

  const cerrar = () => {
    setCerradoPara(empleadoId);
    queryClient.setQueryData<AnunciosPendientesDTO>(queryKey, (actual) =>
      actual
        ? { pendientes: actual.pendientes.filter((pendiente) => pendiente !== clave) }
        : actual,
    );
  };

  return {
    pendiente:
      empleadoId !== null &&
      cerradoPara !== empleadoId &&
      Boolean(data?.pendientes.includes(clave)),
    marcarVisto,
    cerrar,
  };
}
