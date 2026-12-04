/**
 * DTO del servicio externo (API cruda).
 *
 * Endpoint: https://api.gael.cloud/general/public/sismos
 *
 * La API externa (Gael Cloud / Centro Sismológico Nacional) responde un
 * arreglo de objetos donde TODOS los valores vienen como texto, incluidos
 * la magnitud y la profundidad. Este DTO replica fielmente esa estructura
 * y es la única pieza del BFF que conoce el formato original.
 */
export interface SismoApiDto {
  /** Fecha y hora local de Chile, formato "YYYY-MM-DD HH:mm:ss". */
  Fecha: string;
  /** Profundidad del sismo en kilómetros, expresada como texto (ej. "114"). */
  Profundidad: string;
  /** Magnitud Richter expresada como texto (ej. "4.0"). */
  Magnitud: string;
  /** Referencia geográfica textual del epicentro (ej. "34 km al O de Ollagüe"). */
  RefGeografica: string;
  /** Momento en que el registro fue actualizado, en ISO 8601 UTC. */
  FechaUpdate: string;
}

/**
 * La respuesta completa del endpoint externo es un arreglo de sismos.
 */
export type SismosApiResponseDto = SismoApiDto[];
