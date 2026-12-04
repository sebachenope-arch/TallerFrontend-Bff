import { Module } from '@nestjs/common';

import { SismosModule } from './modules/sismos/sismos.module';

/**
 * Módulo raíz del BFF.
 *
 * Cada dominio de la API externa se implementa como un módulo independiente
 * dentro de src/modules/. Para este taller se utiliza el dominio "sismos".
 */
@Module({
  imports: [SismosModule],
})
export class AppModule {}
