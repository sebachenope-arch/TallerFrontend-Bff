import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import relativeTime from 'dayjs/plugin/relativeTime';
import 'dayjs/locale/es';

import { SismoApiDto } from '../dto/sismos-api.dto';
import {
  ColorSeveridad,
  SeveridadSismo,
  SismoClienteDto,
  SismosClienteDto,
} from '../dto/sismos-client.dto';

// Plugins de Day.js usados para interpretar la hora chilena y formatear
// el tiempo transcurrido ("hace 25 minutos") en español.
dayjs.extend(customParseFormat);
dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(relativeTime);
dayjs.locale('es');

const ZONA_HORARIA_CHILE = 'America/Santiago';
const FORMATO_FECHA_API = 'YYYY-MM-DD HH:mm:ss';
const MENSAJE_FALLBACK =
  'No fue posible obtener los datos desde la API pública de sismos. El BFF respondió con un arreglo vacío para mantener disponible la aplicación.';

/**
 * Transforma el DTO externo en el DTO de cliente.
 *
 * Es una clase con métodos estáticos puros: no tiene estado, no realiza
 * peticiones HTTP y no conoce a NestJS. Esto permite probarla de forma
 * aislada y mantiene separadas las responsabilidades del servicio.
 */
export class SismosMapper {
  /**
   * Convierte un sismo crudo en un sismo listo para la UI.
   * Retorna null si el registro no tiene fecha o magnitud válidas.
   */
  static toCliente(api: SismoApiDto, indice = 0): SismoClienteDto | null {
    if (!api || typeof api.Fecha !== 'string' || api.Fecha.trim() === '') {
      return null;
    }

    const fecha = dayjs.tz(api.Fecha.trim(), FORMATO_FECHA_API, ZONA_HORARIA_CHILE);
    if (!fecha.isValid()) {
      return null;
    }

    const magnitud = SismosMapper.aNumero(api.Magnitud);
    if (magnitud === null) {
      return null;
    }

    const profundidad = SismosMapper.aNumero(api.Profundidad);
    const severidad = SismosMapper.clasificarSeveridad(magnitud);

    return {
      id: `sismo-${fecha.format('YYYYMMDDHHmmss')}-${indice}`,
      fechaHora: fecha.format('DD-MM-YYYY HH:mm'),
      fechaTexto: fecha.format('D [de] MMMM [de] YYYY, HH:mm [hrs]'),
      fechaHoraIso: fecha.toISOString(),
      tiempoTranscurrido: fecha.fromNow(),
      referencia: SismosMapper.normalizarTexto(api.RefGeografica),
      magnitud,
      magnitudEscala: SismosMapper.aEscalaVisual(magnitud),
      profundidadKm: profundidad ?? 0,
      severidad,
      colorSeveridad: SismosMapper.colorPorSeveridad(severidad),
    };
  }

  /**
   * Convierte el arreglo externo completo, descarta registros inválidos y
   * ordena desde el sismo más reciente al más antiguo.
   */
  static toLista(api: SismoApiDto[]): SismoClienteDto[] {
    if (!Array.isArray(api)) {
      return [];
    }

    return api
      .map((sismo, indice) => SismosMapper.toCliente(sismo, indice))
      .filter((sismo): sismo is SismoClienteDto => sismo !== null)
      .sort(
        (a, b) =>
          dayjs(b.fechaHoraIso).valueOf() - dayjs(a.fechaHoraIso).valueOf(),
      );
  }

  /**
   * Construye la respuesta exitosa que consume el frontend.
   */
  static toRespuesta(api: SismoApiDto[]): SismosClienteDto {
    const sismos = SismosMapper.toLista(api);

    return {
      actualizadoEn: SismosMapper.calcularActualizacion(api),
      total: sismos.length,
      origen: 'api',
      mensaje:
        sismos.length > 0
          ? 'Datos obtenidos en tiempo real desde la API pública de sismos.'
          : 'La API pública no registra sismos recientes en este momento.',
      sismos,
    };
  }

  /**
   * Respuesta degradada y estructurada: cumple el mismo contrato del DTO
   * de cliente, pero sin datos. También se usa cuando la API responde con
   * un formato inesperado o supera el timeout configurado en Axios.
   */
  static toFallback(motivo?: string): SismosClienteDto {
    const detalle = motivo?.trim();
    return {
      actualizadoEn: dayjs()
        .tz(ZONA_HORARIA_CHILE)
        .format('DD-MM-YYYY HH:mm [hrs]'),
      total: 0,
      origen: 'fallback',
      mensaje: detalle ? `${MENSAJE_FALLBACK} Detalle: ${detalle}` : MENSAJE_FALLBACK,
      sismos: [],
    };
  }

  /**
   * La API entrega FechaUpdate como "2026-12-04T00:05:00.477Z", pero el
   * valor corresponde a la hora local de Chile (el sufijo Z es un detalle
   * de serialización del proveedor). Se interpreta como hora de pared
   * chilena para no desplazar el dato 3 o 4 horas.
   */
  private static aFechaChile(valor: string | undefined): dayjs.Dayjs | null {
    if (typeof valor !== 'string' || valor.trim() === '') {
      return null;
    }

    const texto = valor
      .trim()
      .replace(/Z$/i, '')
      .replace(/[+-]\d{2}:?\d{2}$/, '');
    const normalizado = texto.replace('T', ' ').slice(0, 19);
    const fecha = dayjs.tz(
      normalizado,
      FORMATO_FECHA_API,
      ZONA_HORARIA_CHILE,
    );

    return fecha.isValid() ? fecha : null;
  }

  /** Determina la última actualización informada por la API externa. */
  private static calcularActualizacion(api: SismoApiDto[]): string {
    if (!Array.isArray(api) || api.length === 0) {
      return dayjs()
        .tz(ZONA_HORARIA_CHILE)
        .format('DD-MM-YYYY HH:mm [hrs]');
    }

    const fechas = api
      .map((sismo) => SismosMapper.aFechaChile(sismo?.FechaUpdate))
      .filter((fecha): fecha is dayjs.Dayjs => fecha !== null);

    if (fechas.length === 0) {
      return dayjs()
        .tz(ZONA_HORARIA_CHILE)
        .format('DD-MM-YYYY HH:mm [hrs]');
    }

    let maxima = fechas[0];
    for (const fecha of fechas) {
      if (fecha.isAfter(maxima)) {
        maxima = fecha;
      }
    }

    return maxima
      .tz(ZONA_HORARIA_CHILE)
      .format('DD-MM-YYYY HH:mm [hrs]');
  }

  /**
   * Clasificación solicitada en el taller:
   *  - Leve:     magnitud < 4.0
   *  - Moderado: magnitud entre 4.0 y 5.5 (inclusive)
   *  - Fuerte:   magnitud > 5.5
   */
  private static clasificarSeveridad(magnitud: number): SeveridadSismo {
    if (magnitud > 5.5) {
      return 'Fuerte';
    }
    if (magnitud >= 4.0) {
      return 'Moderado';
    }
    return 'Leve';
  }

  /** Traduce la severidad al color semántico de Material UI. */
  private static colorPorSeveridad(severidad: SeveridadSismo): ColorSeveridad {
    if (severidad === 'Fuerte') {
      return 'error';
    }
    if (severidad === 'Moderado') {
      return 'warning';
    }
    return 'success';
  }

  /** Normaliza la magnitud a la escala visual de 1 a 5 del componente Rating. */
  private static aEscalaVisual(magnitud: number): number {
    return Math.min(5, Math.max(1, Math.round(magnitud)));
  }

  /** Convierte textos numéricos de la API ("4.0", "114", "4,0") a número. */
  private static aNumero(valor: string | number | undefined): number | null {
    if (typeof valor === 'number') {
      return Number.isFinite(valor) ? valor : null;
    }
    if (typeof valor !== 'string') {
      return null;
    }

    const limpio = valor.replace(',', '.').replace(/[^\d.-]/g, '');
    if (limpio === '' || limpio === '-' || limpio === '.') {
      return null;
    }

    const numero = Number.parseFloat(limpio);
    return Number.isFinite(numero) ? numero : null;
  }

  /** Colapsa espacios y aplica capitalización inicial a un texto. */
  private static normalizarTexto(valor: string | undefined): string {
    const texto = (valor ?? '').replace(/\s+/g, ' ').trim();
    if (texto === '') {
      return 'Referencia no disponible';
    }
    return texto.charAt(0).toUpperCase() + texto.slice(1);
  }
}
