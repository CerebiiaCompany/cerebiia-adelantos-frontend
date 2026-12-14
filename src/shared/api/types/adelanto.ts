// ⚠️ AGNOSTIC — adelantos API types (backend /adelantos/solicitudes/)

export type EstadoSolicitud =
  | "solicitado"
  | "en_revision"
  | "aprobado"
  | "rechazado"
  | "pagado";

export interface SolicitudAdelantoDTO {
  id: string;
  empleado_id: string;
  empresa_id: string;
  monto: string;
  monto_neto?: string;
  monto_a_recibir?: string;
  tarifa_fija_por_cuota_snapshot?: string;
  tarifa_total?: string;
  numero_cuotas_snapshot: number;
  plazo_dias_snapshot: number;
  estado: EstadoSolicitud;
  created_at: string;
  updated_at?: string;
  decidido_por_id?: string | null;
  decidido_en?: string | null;
  pagado_en?: string | null;
  /** Motivo ingresado por el super admin al rechazar (null si no está rechazada). */
  motivo_rechazo?: string | null;
  /** Path del FileField (legacy / admin). Preferir comprobante_pago_url. */
  comprobante_pago?: string | null;
  /** URL usable de evidencia (absoluta o /media/...). Fuente de verdad para el front. */
  comprobante_pago_url?: string | null;
}

/** Item de GET /adelantos/empresa/historial-solicitudes/ */
export interface HistorialSolicitudEmpresaDTO {
  id: string;
  empleado_id: string;
  empleado_nombre: string;
  empleado_documento: string;
  monto: string;
  monto_neto: string;
  tarifa_total: string;
  /** Snapshot de tarifa fija por cuota al crear la solicitud. */
  tarifa_fija_por_cuota_snapshot?: string;
  numero_cuotas_snapshot: number;
  estado: EstadoSolicitud;
  created_at: string;
  decidido_por_id: string | null;
  decidido_por_nombre: string | null;
  decidido_en: string | null;
  /** Motivo del rechazo (presente cuando estado = rechazado). */
  motivo_rechazo?: string | null;
  comprobante_pago?: string | null;
  /** URL usable; nunca null si hay evidencia (FileField o URL externa). */
  comprobante_pago_url: string | null;
  pagado_en: string | null;
  cuotas?: CuotaAdelantoDTO[];
}

export interface HistorialSolicitudesEmpresaParams {
  estado?: EstadoSolicitud;
  fecha_desde?: string;
  fecha_hasta?: string;
  page?: number;
  page_size?: number;
}

export interface CuotaAdelantoDTO {
  id: string;
  solicitud_id: string;
  numero: number;
  monto: string;
  tarifa_cuota: string;
  fecha_corte: string;
  estado: "pendiente" | "pagado";
  fecha_pago: string | null;
}

export interface SolicitudDetalleDTO {
  solicitud: SolicitudAdelantoDTO;
  cuotas: CuotaAdelantoDTO[];
}

export interface TendenciaMensualDTO {
  anio: number;
  mes: number;
  monto_total: string;
  total: number;
}

export interface MiSituacionFinancieraResumenDTO {
  total_solicitudes: number;
  conteo_por_estado: Partial<Record<EstadoSolicitud, number>>;
  monto_total_solicitado: string;
  monto_total_aprobado: string;
  monto_total_solicitado_mes?: string;
  total_adelantado_mes?: string | number;
  ultima_solicitud: SolicitudAdelantoDTO | null;
  solicitud_activa: boolean;
}

export interface MiSituacionFinancieraDTO {
  salario: string;
  saldo_disponible: string;
  monto_maximo_solicitable: string;
  monto_minimo?: string;
  porcentaje_maximo: string;
  cuotas_maximas: number;
  tarifa_por_cuota: string;
  plazo_maximo_dias: number;
  /** True si el próximo adelanto aplica promo de primera cuota gratis. */
  primera_cuota_gratis_disponible?: boolean;
  /** Total de adelantos comprometidos o solicitados en el mes en curso. */
  total_adelantado_mes?: string | number;
  /** True si el empleado cumple con la antigüedad mínima requerida por la empresa para solicitar adelantos. */
  cumple_antiguedad_minima?: boolean;
  antiguedad_minima_dias?: number;
  dias_antiguedad_actual?: number;
  dias_faltantes_antiguedad?: number;
  mensaje_antiguedad?: string;
  resumen: MiSituacionFinancieraResumenDTO;
  tendencia_mensual: TendenciaMensualDTO[];
}

export interface CrearSolicitudAdelantoRequest {
  monto: string;
  numero_cuotas: number;
}

export interface EmpleadoEmpresaSummaryDTO {
  id: string;
  nombre?: string;
  razon_social?: string;
}

/**
 * Contrato real de GET /empleados/me/ (7 campos core).
 * Campos opcionales pueden venir de futuros enriquecimientos;
 * banco/documento/fecha: preferir sesión de login o mi-situacion-financiera.
 */
export interface EmpleadoMeDTO {
  empleado_id: string;
  nombre: string;
  salario: string;
  empresa_id: string;
  porcentaje_maximo_adelanto: string;
  monto_maximo_adelanto: string;
  /** Monto que aún puede solicitar (fuente de verdad del backend). */
  saldo_disponible?: string;
  /** Aceptó T&C + tratamiento de datos al activar cuenta. */
  acepto_tratamiento_datos_y_terminos?: boolean;
  empresa_nombre?: string;
  empresa?: EmpleadoEmpresaSummaryDTO;
  tarifa_fija_por_cuota?: string;
  numero_maximo_cuotas?: number;
  plazo_maximo_dias?: number;
  documento?: string;
  banco_nombre?: string;
  numero_cuenta?: string;
  tipo_cuenta?: string;
  fecha_ingreso?: string;
}

/** Detalle de cuota a descontar — GET /adelantos/empresa/referencia-nomina/ */
export interface ReferenciaNominaDetalleDTO {
  inicio_periodo: string;
  fin_periodo: string;
  numero_documento: string;
  nombre: string;
  apellido: string;
  solicitud_id: string;
  cuota_numero: number;
  total_cuotas: number;
  fecha_corte: string;
  monto_a_descontar: string;
  monto_solicitud: string;
  tarifa_cuota: string;
  tarifa_total_solicitud: string;
  estado_cuota: string;
}

/** Resumen por empleado del periodo de descuentos. */
export interface ReferenciaNominaResumenDTO {
  inicio_periodo: string;
  fin_periodo: string;
  numero_documento: string;
  nombre: string;
  apellido: string;
  cantidad_adelantos: number;
  total_cuotas: number;
  detalle_cuotas: string;
  total_costo_servicio: string;
  total_neto_transferido: string;
  total_solicitado: string;
  total_a_descontar_mes: string;
  total_a_pagar_proveedor: string;
}

export interface ReferenciaNominaTotalesDTO {
  cantidad_adelantos: number;
  total_cuotas: number;
  total_costo_servicio: string;
  total_neto_transferido: string;
  total_solicitado: string;
  total_a_descontar_mes: string;
  total_a_pagar_proveedor: string;
}

/** Respuesta de GET /adelantos/empresa/referencia-nomina/?periodo=YYYY-MM */
export interface ReferenciaNominaDTO {
  empresa_id: string;
  empresa_nombre: string;
  empresa_nit: string;
  periodo: string;
  inicio_periodo: string;
  fin_periodo: string;
  detalle: ReferenciaNominaDetalleDTO[];
  resumen: ReferenciaNominaResumenDTO[];
  total_a_descontar: string;
  totales: ReferenciaNominaTotalesDTO;
}

export interface CuentaCobroEmpresaDTO {
  id: string;
  empresa_id: string;
  periodo: string;
  adelanto_ids: string[];
  monto_pagado: string;
  monto_comision: string;
  monto_total_cobrar: string;
  estado: string;
  documento_cobro?: string | null;
  documento_cobro_url?: string | null;
  evidencia_pago?: string | null;
  evidencia_pago_url?: string | null;
  fecha_emision?: string | null;
  fecha_evidencia?: string | null;
  fecha_verificacion?: string | null;
  nota_revision?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

/** GET /adelantos/mi-disponibilidad/ — si el empleado puede pedir adelantos hoy. */
export interface DisponibilidadServicioDTO {
  puede_solicitar: boolean;
  codigo:
    | "activo"
    | "empresa_suspendida"
    | "empresa_en_mora"
    | "empresa_sin_credito"
    /** Hoy no es un día habilitado del mes (solo del 1 al 20). */
    | "fuera_de_ventana";
  mensaje: string | null;
}

export type EstadoCarteraEmpresa = "al_dia" | "por_vencer" | "en_gracia" | "en_mora";

export type EstadoPeriodoCobro =
  | "en_curso"
  | "por_vencer"
  | "en_gracia"
  | "en_mora"
  | "pagado"
  | "pagado_tarde"
  /** Anterior al inicio del control de cobro: se da por saldado. */
  | "saldado_inicial";

export interface PagoEmpresaCobroDTO {
  id: string;
  pago_fecha: string | null;
  monto_recibido: string | null;
  referencia: string | null;
  cuotas: number;
}

export interface PeriodoCobroEmpresaDTO {
  periodo: string;
  estado: EstadoPeriodoCobro;
  fecha_cierre: string;
  fecha_vencimiento: string;
  fecha_limite_gracia: string;
  cuotas: number;
  cuotas_pagadas: number;
  empleados: number;
  capital: string;
  comision: string;
  total: string;
  monto_pagado: string;
  pendiente: string;
  ultimo_pago: string | null;
  dias_para_vencer: number | null;
  dias_mora: number;
  /** Negativo = pagó antes del vencimiento; positivo = días de retraso. */
  dias_pago_vs_vencimiento: number | null;
  pagos: PagoEmpresaCobroDTO[];
}

export interface AlertaCobroEmpresaDTO {
  periodo: string;
  tipo: "por_vencer" | "vencido" | "en_mora";
  monto_pendiente: string;
  fecha_vencimiento: string;
  fecha_limite_gracia: string;
  dias: number;
  /** "saldo" = lo que faltó de un pago incompleto. */
  concepto?: "periodo" | "saldo";
}

/** GET /adelantos/empresa/estado-cuenta/ — lo que la empresa le debe a Cerebiia. */
export interface EstadoCuentaEmpresaDTO {
  empresa_id: string;
  empresa_nombre: string;
  estado_cartera: EstadoCarteraEmpresa;
  dias_mora: number;
  monto_vencido: string;
  monto_por_cobrar: string;
  periodo_impago_mas_antiguo: string | null;
  vencimiento_impago_mas_antiguo: string | null;
  ultimo_pago_en: string | null;
  plazo_pago_dias: number;
  dias_gracia_pago: number;
  dia_liberacion: number;
  liberacion_automatica: boolean;
  limite_credito: string | null;
  exposicion_credito: string;
  /** Todo lo que debe hoy, incluido el mes en curso y lo que está por enviarse. */
  deuda_total: string;
  credito_disponible: string | null;
  proxima_liberacion: string | null;
  liberacion_permitida: boolean;
  adelantos_suspendidos: boolean;
  comportamiento: {
    periodos_pagados: number;
    a_tiempo: number;
    tarde: number;
    promedio_dias_vs_vencimiento: string | null;
    max_dias_retraso: number;
  };
  alertas: AlertaCobroEmpresaDTO[];
  periodos: PeriodoCobroEmpresaDTO[];
  /** Inicio del control de cobro (YYYY-MM-01); lo anterior se da por saldado. */
  cobro_desde: string | null;
  /** Pagos parciales acumulados que se suman al próximo pago. */
  saldo_pendiente: string;
  /** Lo pagado de más, que se descuenta del próximo pago. */
  saldo_a_favor: string;
  movimientos_saldo: MovimientoSaldoEmpresaDTO[];
}

/** Movimiento del saldo corriente de la empresa con Cerebiia. */
export interface MovimientoSaldoEmpresaDTO {
  id: string;
  tipo: "diferencia_pago" | "abono" | "condonacion" | "devolucion";
  etiqueta: string;
  /** + la empresa debe más; - debe menos / saldo a favor. */
  monto: string;
  saldo_resultante: string;
  fecha: string;
  periodo: string | null;
  referencia: string | null;
}
