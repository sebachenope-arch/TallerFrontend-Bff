import { Module } from '@nestjs/common';

import { SismosController } from './sismos.controller';
import { SismosService } from './sismos.service';

/**
 * Módulo de dominio "sismos": agrupa controlador y servicio.
 */
@Module({
  controllers: [SismosController],
  providers: [SismosService],
})
export class SismosModule {}
