import { Controller, Get } from '@nestjs/common';

import { SismosClienteDto } from './dto/sismos-client.dto';
import { SismosService } from './sismos.service';

/**
 * Endpoint público del BFF.
 *
 * GET http://localhost:3000/api/sismos
 *
 * El frontend SOLO conoce esta ruta; nunca consulta la API externa.
 * El servicio siempre responde 200 con el contrato SismosClienteDto,
 * incluso cuando la API externa falla (respuesta degradada con origen
 * "fallback" y arreglo de sismos vacío).
 */
@Controller('api/sismos')
export class SismosController {
  constructor(private readonly sismosService: SismosService) {}

  @Get()
  obtenerSismos(): Promise<SismosClienteDto> {
    return this.sismosService.obtenerSismos();
  }
}
