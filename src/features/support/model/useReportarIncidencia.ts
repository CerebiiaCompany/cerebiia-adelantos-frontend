import { useMutation } from "@tanstack/react-query";
import { soporteEndpoints } from "@/shared/api/endpoints";
import type { ReportarIncidenciaRequest } from "@/shared/api/types";

/** Envía la incidencia al correo de soporte. */
export function useReportarIncidencia() {
  return useMutation({
    mutationFn: (data: ReportarIncidenciaRequest) => soporteEndpoints.reportarIncidencia(data),
  });
}
