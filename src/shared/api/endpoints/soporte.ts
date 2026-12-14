// ⚠️ AGNOSTIC — no react-router-dom, no react-dom, no UI imports

import { http } from "../client";
import type {
  IncidenciaReportadaResponse,
  ReportarIncidenciaRequest,
} from "../types/soporte";

export const soporteEndpoints = {
  /** Envía la incidencia al correo de soporte. Funciona con o sin sesión. */
  reportarIncidencia: (body: ReportarIncidenciaRequest) =>
    http.post<IncidenciaReportadaResponse>("/soporte/incidencias/", body),
};
