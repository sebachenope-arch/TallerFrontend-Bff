import { Injectable, Logger } from '@nestjs/common';
import axios, { AxiosInstance } from 'axios';

import { SismosApiResponseDto } from './dto/sismos-api.dto';
import { SismosClienteDto } from './dto/sismos-client.dto';
import { SismosMapper } from './mapper/sismos.mapper';

/** URL oficial de la API pública de últimos sismos (Gael Cloud / CSN). */
const URL_API_POR_DEFECTO =
  'https://api.gael.cloud/general/public/sismos';

/** Tiempo máximo de espera de la API externa, en milisegundos. */
const TIMEOUT_POR_DEFECTO_MS = 8000;

interface ConfiguracionApi {
  url: string;
  timeoutMs: number;
}

/**
 * Servicio que actúa como intermediario entre el frontend y la API externa.
 *
 * Responsabilidades:
 *  1. Ejecutar la llamada HTTP con Axios y un timeout explícito.
 *  2. Delegar la transformación al mapper.
 *  3. Capturar cualquier fallo (timeout, error de red, 4xx/5xx, formato
 *     inesperado) y responder con el DTO de fallback sin tumbar el BFF.
 */
@Injectable()
export class SismosService {
  private readonly logger = new Logger(SismosService.name);
  private readonly http: AxiosInstance;

  constructor() {
    this.http = axios.create({
      headers: {
        Accept: 'application/json',
      },
    });
  }

  /**
   * Obtiene los últimos sismos desde la API pública y los adapta al
   * contrato del frontend. Nunca lanza una excepción hacia el controlador.
   */
  async obtenerSismos(): Promise<SismosClienteDto> {
    const { url, timeoutMs } = this.obtenerConfiguracion();

    try {
      this.logger.log(`Consultando API externa (timeout ${timeoutMs} ms)...`);
      const respuesta = await this.http.get<SismosApiResponseDto>(url, {
        timeout: timeoutMs,
      });

      if (!Array.isArray(respuesta.data)) {
        throw new Error(
          'La API externa devolvió un formato inesperado (se esperaba un arreglo de sismos).',
        );
      }

      const resultado = SismosMapper.toRespuesta(respuesta.data);
      this.logger.log(
        `Respuesta exitosa: ${resultado.total} sismos adaptados al DTO de cliente.`,
      );
      return resultado;
    } catch (error) {
      const detalle = this.describirError(error);
      this.logger.error(`Fallo al consultar la API externa: ${detalle}`);
      return SismosMapper.toFallback(detalle);
    }
  }

  /**
   * Lee la configuración en cada llamada para facilitar pruebas locales
   * (por ejemplo, forzar el fallback con una URL inválida).
   */
  private obtenerConfiguracion(): ConfiguracionApi {
    const url =
      (process.env.SISMOS_API_URL ?? '').trim() || URL_API_POR_DEFECTO;
    const timeoutConfigurado = Number(
      process.env.SISMOS_API_TIMEOUT_MS ?? TIMEOUT_POR_DEFECTO_MS,
    );
    const timeoutMs =
      Number.isFinite(timeoutConfigurado) && timeoutConfigurado > 0
        ? timeoutConfigurado
        : TIMEOUT_POR_DEFECTO_MS;

    return { url, timeoutMs };
  }

  /** Traduce el error técnico a un detalle breve y legible para el DTO. */
  private describirError(error: unknown): string {
    if (axios.isAxiosError(error)) {
      if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
        return 'tiempo de espera agotado (timeout).';
      }
      if (error.response) {
        return `la API externa respondió HTTP ${error.response.status}.`;
      }
      return `error de red (${error.code ?? 'sin código'}).`;
    }

    if (error instanceof Error) {
      return error.message;
    }

    return 'error desconocido.';
  }
}
