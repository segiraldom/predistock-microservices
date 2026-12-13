# ms-usuarios

Microservicio encargado de los usuarios, los roles y la autenticación de PrediStock: inicio y cierre de sesión, recuperación y cambio de contraseña. Emite el token JWT que el API Gateway valida en cada petición.

| | |
|---|---|
| **Tecnología** | Node.js / Express |
| **Base de datos** | PostgreSQL (`autentificacion_db`) |
| **Puerto local** | 3000 |
| **Ruta vía Gateway** | `/api/usuarios` |
| **Requerimientos** | RF07, RF08, RNF07 |

## Modelo de datos

Para la representación del modelo de datos se utilizó DBDiagram. El código fuente del diagrama está en [`docs/db-diagram.txt`](docs/db-diagram.txt) para futuras modificaciones.

![Modelo de datos usuarios](docs/modelo-datos-usuarios.png)

**Decisiones principales**
- **Roles fijos** (ADMIN, OPERADOR_BODEGA, ANALISTA): se cargan como datos iniciales y sus permisos se definen por ruta en el API Gateway.
- **Contraseñas como hash bcrypt** (RNF07): nunca se guarda ni se devuelve la contraseña.
- **JWT sin estado:** el token no se guarda en el servidor; el Gateway verifica su firma y su expiración. Por eso no existe una tabla de sesiones. Al cerrar sesión, el cliente descarta el token, que sigue vigente hasta su expiración (12 horas). Por la misma razón, un usuario dado de baja ya no puede iniciar sesión, pero un token que ya tenía sigue siendo válido hasta que vence.
- **`tokens_recuperacion`:** guarda solo el hash del token enviado por correo, con expiración y de un solo uso.
- **Baja lógica** (`activo`): un usuario no se elimina porque aparece en el kardex como responsable de movimientos.

## Contrato de API

Contrato OpenAPI: [`docs/usuarios-openapi.yaml`](docs/usuarios-openapi.yaml). Para visualizarlo, copiar su contenido en [Swagger Editor](https://editor.swagger.io/). El contrato incluye `GET /usuarios/{id}`, que aún no está implementado (ver [Endpoints principales](#endpoints-principales)).

![Autenticación](docs/Contratos_api/Autenticación.png)

Capturas por grupo en [`docs/Contratos_api/`](docs/Contratos_api/): Descripción, Autenticación, Usuarios, Roles y Schemas.

## Endpoints principales

Rutas vía Gateway (prefijo `/api/usuarios`). La tabla completa de permisos está en el [README del API Gateway](../api-gateway/README.md).

| Ruta | Método | Token | Descripción |
|---|---|---|---|
| `/auth/login` | POST | No | Inicia sesión y devuelve el JWT y los datos del usuario |
| `/auth/recuperar-password` | POST | No | Genera un token de recuperación de un solo uso (1 hora de validez) |
| `/auth/restablecer-password` | POST | No | Cambia la contraseña con el token de recuperación |
| `/auth/me` | GET | Sí | Perfil del usuario autenticado |
| `/auth/cambiar-password` | PUT | Sí | Cambia la contraseña conociendo la actual |
| `/auth/logout` | POST | Sí | Cierre de sesión (el cliente descarta el token) |
| `/usuarios` | GET, POST | Sí (ADMIN) | Lista y crea usuarios |
| `/usuarios/{id}` | PUT | Sí (ADMIN) | Actualiza, asigna rol y bodega; la baja lógica se hace con `{"activo": false}` (así lo hace el frontend) |
| `/usuarios/{id}` | DELETE | Sí (ADMIN) | **Limitación conocida:** la ruta existe pero no cambia el usuario; para darlo de baja usar `PUT` con `activo: false` |
| `/roles` | GET | Sí | Catálogo de roles |
| `/health` | GET | No | Estado del servicio (solo red interna) |

### Recuperación de contraseña en desarrollo

El servicio **no envía correo**: la respuesta es siempre la misma exista o no el correo, y fuera de producción el token queda **solo en el log** del servicio. Para probar el flujo:

```bash
curl -s -X POST http://localhost:8000/api/usuarios/auth/recuperar-password \
  -H "Content-Type: application/json" -d '{"email":"admin@predistock.com"}'
docker compose logs ms-usuarios | grep "Token de recuperación"      # Docker Compose
kubectl logs -n predistock deploy/ms-usuarios | grep "Token de recuperación"   # Kubernetes
curl -s -X POST http://localhost:8000/api/usuarios/auth/restablecer-password \
  -H "Content-Type: application/json" -d '{"token":"<TOKEN_DEL_LOG>","new_password":"NuevaClave2026*"}'
```

## Cómo se ejecuta

Con Docker Compose, desde la raíz del repositorio (necesita el archivo `.env`, ver el [README principal](../README.md)):

```bash
docker compose up -d --build autentificacion-db ms-usuarios seed-usuarios
docker compose ps                    # ms-usuarios debe quedar "Up"
docker compose logs -f ms-usuarios
```

Al arrancar, el servicio crea las tablas si no existen (`initDb`). El puerto 3000 no se publica: se usa por el Gateway (`http://localhost:8000/api/usuarios/...`). En Kubernetes, los manifiestos están en [`k8s/`](k8s/) y el Job `seed-usuarios` carga los usuarios de demostración.

### Variables de entorno

| Variable | Para qué sirve |
|---|---|
| `PORT` | Puerto de Express (3000) |
| `DATABASE_URL` | Conexión a `autentificacion_db` |
| `JWT_SECRET` | Clave con la que se firman los tokens; **debe ser la misma que usa el API Gateway** |
| `JWT_EXPIRES_IN` | **No se usa:** la duración del token está fija en 12 horas en `controllers/authController.js`, aunque el ConfigMap define `8h` |
| `NODE_ENV` | Con `production` no se escribe el token de recuperación en el log |

En Compose salen del `.env` de la raíz; en Kubernetes, del ConfigMap `usuarios-config` y el Secret `usuarios-secret`.

## Datos de demostración (seeder)

`seed.js` crea los roles (ADMIN, OPERADOR_BODEGA, ANALISTA) y tres usuarios de demostración, cuyas credenciales están en el [README principal](../README.md#usuarios-de-demostración). Es idempotente. En Compose lo ejecuta el servicio de un solo uso `seed-usuarios`; en Kubernetes, el Job `seed-usuarios`. Manualmente: `npm run seed`.

## Pruebas

Pruebas automáticas con Jest y Supertest en [`tests/credenciales.test.js`](tests/credenciales.test.js) (4 pruebas sobre el manejo de credenciales):

```bash
cd ms-usuarios && npm install && npm test
```

[`tests/locustfile.py`](tests/locustfile.py) es un archivo de rendimiento previo; las pruebas de rendimiento vigentes están en [`performance-tests/`](../performance-tests/locustfile.py).
