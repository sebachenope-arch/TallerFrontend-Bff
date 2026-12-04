# BFF — Últimos Sismos de Chile (NestJS)

Backend for Frontend desarrollado en **NestJS 11 + TypeScript** que consume la API pública
de últimos sismos de **Gael Cloud / Centro Sismológico Nacional**, transforma la respuesta
con DTOs y un mapper, y expone un contrato limpio al cliente React.

## Integrantes

> Completar antes de la entrega.

| Nombre completo | Rol USM | Correo |
| --- | --- | --- |
| Nombre Integrante 1 | Estudiante de Ingeniería Civil Informática · USM | integrante1@usm.cl |
| Nombre Integrante 2 | Estudiante de Ingeniería Civil Informática · USM | integrante2@usm.cl |

## API externa

- URL: `https://api.gael.cloud/general/public/sismos`
- Respuesta: arreglo con `Fecha`, `Profundidad`, `Magnitud`, `RefGeografica` y `FechaUpdate`.
- No requiere autenticación.

## Requisitos

- Node.js 20.19 o superior.
- npm 10 o superior.
- Puerto 3000 disponible.

## Instalación y ejecución

```bash
npm install
npm run start:dev
```

El endpoint queda disponible en:

```text
GET http://localhost:3000/api/sismos
```

Verificación rápida:

```bash
curl http://localhost:3000/api/sismos
```

```powershell
Invoke-RestMethod http://localhost:3000/api/sismos | ConvertTo-Json -Depth 5
```

## Variables de entorno

| Variable | Por defecto | Descripción |
| --- | --- | --- |
| `PORT` | `3000` | Puerto del BFF. |
| `SISMOS_API_URL` | `https://api.gael.cloud/general/public/sismos` | URL externa. |
| `SISMOS_API_TIMEOUT_MS` | `8000` | Timeout de Axios (ms). |

Ejemplo PowerShell:

```powershell
$env:PORT = "3000"
$env:SISMOS_API_TIMEOUT_MS = "8000"
npm run start:dev
```

## Resiliencia y fallback

`SismosService` envuelve la llamada a Axios en `try/catch` con timeout. Si la API externa
responde 5xx, no responde, se cae o entrega un formato inesperado, el BFF **no colapsa**:
retorna HTTP 200 con el mismo contrato del DTO de cliente, `origen: "fallback"`, `total: 0`,
`sismos: []` y un mensaje descriptivo.

Para probarlo:

```powershell
$env:SISMOS_API_URL = "http://127.0.0.1:9/sin-api"
$env:SISMOS_API_TIMEOUT_MS = "1500"
npm run start:dev
```

```bash
SISMOS_API_URL=http://127.0.0.1:9/sin-api SISMOS_API_TIMEOUT_MS=1500 npm run start:dev
```

## Estructura

```text
src/
├── modules/
│   └── sismos/
│       ├── dto/
│       │   ├── sismos-api.dto.ts
│       │   └── sismos-client.dto.ts
│       ├── mapper/
│       │   └── sismos.mapper.ts
│       ├── sismos.controller.ts
│       ├── sismos.module.ts
│       └── sismos.service.ts
├── app.module.ts
└── main.ts
```

## Scripts

| Comando | Descripción |
| --- | --- |
| `npm run start` | Inicia el BFF. |
| `npm run start:dev` | Inicia con recarga automática. |
| `npm run build` | Compila a `dist/`. |
| `npm run start:prod` | Ejecuta el build compilado. |
| `npm run typecheck` | Verifica tipos. |

## Frontend

El cliente React 19 vive en el repositorio `frontend-client` y consume exclusivamente
`http://localhost:3000/api/sismos`. Mantener `app.enableCors()` habilitado en `main.ts`.
