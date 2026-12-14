// ⚠️ AGNOSTIC — no react-router-dom, no react-dom, no UI imports

/** Dónde estaba la persona cuando pidió ayuda (debe coincidir con el backend). */
export type ContextoIncidencia =
  | "activacion_codigo"
  | "activacion"
  | "registro"
  | "login"
  | "recuperar_contrasena"
  | "cuenta_bancaria"
  | "adelanto"
  | "app_empleado"
  | "app_empresa"
  | "otro";

export interface ReportarIncidenciaRequest {
  contexto: ContextoIncidencia;
  mensaje: string;
  nombre?: string;
  correo?: string;
  telefono?: string;
  documento?: string;
  pagina?: string;
  /** Campo trampa para robots: siempre vacío desde el portal. */
  sitio_web?: string;
}

export interface IncidenciaReportadaResponse {
  radicado: string;
}
