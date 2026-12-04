import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module';

/**
 * Punto de entrada del BFF.
 *
 * - Habilita CORS para que el cliente Vite (http://localhost:5173) pueda
 *   consumir el endpoint sin bloqueos del navegador.
 * - Escucha en el puerto 3000 (configurable con la variable PORT).
 */
async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);

  // Requisito del taller: permitir peticiones desde el cliente Vite.
  app.enableCors();

  const puerto = Number(process.env.PORT ?? 3000);
  const puertoFinal = Number.isFinite(puerto) && puerto > 0 ? puerto : 3000;

  await app.listen(puertoFinal);

  Logger.log(
    `BFF de sismos escuchando en http://localhost:${puertoFinal}/api/sismos`,
    'Bootstrap',
  );
}

void bootstrap();
