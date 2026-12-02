import { useQuery } from "@tanstack/react-query";
import { adelantosEndpoints } from "@/shared/api/endpoints";
import { env } from "@/shared/config/env";

export const EMPRESA_ESTADO_CUENTA_QUERY_KEY = [
  "adelantos",
  "empresa",
  "estado-cuenta",
] as const;

/** Estado de cuenta de la empresa con Cerebiia: periodos, vencimientos y pagos. */
export function useEmpresaEstadoCuenta() {
  return useQuery({
    queryKey: EMPRESA_ESTADO_CUENTA_QUERY_KEY,
    queryFn: () => adelantosEndpoints.getEstadoCuentaEmpresa(),
    enabled: Boolean(env.apiUrl),
    staleTime: 60_000,
    refetchOnWindowFocus: true,
  });
}
