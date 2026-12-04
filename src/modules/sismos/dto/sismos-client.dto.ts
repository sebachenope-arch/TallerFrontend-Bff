/**
 * DTO expuesto al frontend (modelo limpio y simplificado).
 *
 * Contiene únicamente los atributos que la UI necesita para renderizar
 * tarjetas, tabla, chips, rating y el diálogo de detalle. Los valores ya
 * vienen normalizados y formateados por el mapper: el cliente React no
 * debe parsear fechas, magnitudes ni textos.
 */

/** Categoría de severidad calculada a partir de la magnitud Richter. */
export type SeveridadSismo = 'Leve' | 'Moderado' | 'Fuerte';

/** Color de Material UI asociado a la severidad. */
export type ColorSeveridad = 'success' | 'warning' | 'error';

/** Indica si los datos provienen de la API o de la respuesta degradada. */
export type OrigenDatos = 'api' | 'fallback';

/** Un sismo ya transformado y listo para pintar en la interfaz. */
export interface SismoClienteDto {
  /** Identificador estable para las keys de React. */
  id: string;
  /** Fecha y hora local de Chile formateada, ej. "03-12-2026 23:33". */
  fechaHora: string;
  /** Fecha y hora legible para el diálogo, ej. "3 de diciembre de 2026, 23:33 hrs". */
  fechaTexto: string;
  /** Fecha y hora en ISO 8601, útil para ordenar o comparar. */
  fechaHoraIso: string;
  /** Tiempo transcurrido relativo, ej. "hace 25 minutos". */
  tiempoTranscurrido: string;
  /** Referencia geográfica normalizada del epicentro. */
  referencia: string;
  /** Magnitud Richter numérica (ej. 4.0). */
  magnitud: number;
  /** Magnitud normalizada a la escala visual de 1 a 5 usada por <Rating />. */
  magnitudEscala: number;
  /** Profundidad en kilómetros como número. */
  profundidadKm: number;
  /** Severidad categórica del evento. */
  severidad: SeveridadSismo;
  /** Color MUI sugerido para el Chip de severidad. */
  colorSeveridad: ColorSeveridad;
}

/** Contrato completo que consume el frontend en GET /api/sismos. */
export interface SismosClienteDto {
  /** Última actualización del registro, formateada para mostrar. */
  actualizadoEn: string;
  /** Cantidad de sismos incluidos en la respuesta. */
  total: number;
  /** Origen de los datos: API externa o fallback del BFF. */
  origen: OrigenDatos;
  /** Mensaje informativo para la UI (estado normal, vacío o degradado). */
  mensaje: string;
  /** Listado de sismos ordenado desde el más reciente al más antiguo. */
  sismos: SismoClienteDto[];
}
