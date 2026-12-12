# API Gateway

Único punto de entrada de PrediStock. Toda petición externa pasa por el Gateway, que valida el token, verifica los permisos del rol y reenvía la petición al microservicio correspondiente (RNF09).

| | |
|---|---|
| **Tecnología** | PHP 8.4 / Laravel |
| **Base de datos** | No tiene |
| **Puerto local** | 8000 |

## Responsabilidades

1. **Validar el JWT** emitido por ms-usuarios: verifica la firma y la fecha de expiración, sin consultar ninguna base de datos.
2. **Autorizar** según el rol incluido en el token (tabla de abajo).
3. **Enrutar** la petición al microservicio según el prefijo de la ruta.
4. **Propagar la identidad** al microservicio en cabeceras: `X-Usuario-Id`, `X-Rol` y `X-Bodega-Id`.

El Gateway no tiene contrato OpenAPI propio porque no tiene lógica de negocio: sus rutas son las de los microservicios, documentadas en el contrato de cada uno.

## Tabla de enrutamiento y autorización

| Ruta | Método | Destino | Token | Roles permitidos |
|---|---|---|---|---|
| `/api/usuarios/auth/login`, `/auth/recuperar-password`, `/auth/restablecer-password` | POST | ms-usuarios:3000 | No | Público |
| `/api/usuarios/auth/me`, `/auth/cambiar-password`, `/auth/logout` | GET, PUT, POST | ms-usuarios:3000 | Sí | Todos |
| `/api/usuarios/usuarios/**` | Todos | ms-usuarios:3000 | Sí | ADMIN |
| `/api/usuarios/roles` | GET | ms-usuarios:3000 | Sí | Todos |
| `/api/catalogo/**` | GET | ms-catalogo:8001 | Sí | Todos |
| `/api/catalogo/**` | POST, PUT, DELETE | ms-catalogo:8001 | Sí | ADMIN |
| `/api/existencias/**` | GET | ms-existencias:8002 | Sí | Todos |
| `/api/existencias/movimientos`, `/traslados`, `/devoluciones`, `/ordenes-compra/{id}/recepciones` | POST | ms-existencias:8002 | Sí | ADMIN, OPERADOR_BODEGA (solo su bodega) |
| `/api/existencias/**` (resto de escrituras) | POST, PUT, PATCH | ms-existencias:8002 | Sí | ADMIN |
| `/api/analytics/**` | Todos | ms-analitica:5000 | Sí | ADMIN, ANALISTA |
| `/api/notifications/**` | Todos | ms-notificaciones:5001 | Sí | Todos |

La comunicación interna entre microservicios (por ejemplo, ms-existencias → ms-catalogo o ms-existencias → ms-notificaciones) se hace directamente por la red interna, sin pasar por el Gateway.

## Errores que responde el propio Gateway

| Código | Caso |
|---|---|
| 401 | Token ausente, inválido o vencido |
| 403 | El rol no tiene permiso para la ruta |
| 404 | La ruta no corresponde a ningún microservicio |
| 503 | El microservicio destino no está disponible |

## Cómo funciona por dentro

| Archivo | Función |
|---|---|
| [`routes/api.php`](routes/api.php) | Todas las rutas y la función `forwardToService`, que reenvía método, cuerpo, parámetros y cabeceras al microservicio (timeout de conexión 0,5 s, de respuesta 30 s) |
| [`app/Http/Middleware/JwtAuthenticate.php`](app/Http/Middleware/JwtAuthenticate.php) | Valida firma HS256 y expiración del JWT, normaliza el rol y comprueba los roles permitidos de cada grupo de rutas (`jwt.auth:ADMIN,ANALISTA`) |
| [`config/cors.php`](config/cors.php) | CORS para el frontend |

El Gateway no consulta ninguna base de datos. Las rutas protegidas tampoco consultan a ms-usuarios: les basta el secreto compartido.

## Cómo se ejecuta

Con Docker Compose, desde la raíz del repositorio (necesita el `.env`, ver el [README principal](../README.md)):

```bash
docker compose up -d --build api-gateway
curl -s http://localhost:8000/api/ruta-inexistente     # 404 del propio Gateway
```

El contenedor usa `php artisan serve` con 4 procesos (`PHP_CLI_SERVER_WORKERS=4`). Es el único servicio, junto con el frontend, que se publica fuera de la red interna: puerto 8000 en Compose y NodePort 30080 en Kubernetes. Los manifiestos están en [`k8s/`](k8s/) e incluyen un HorizontalPodAutoscaler (2 a 5 réplicas por CPU) y un `readinessProbe` por puerto, para que el Service no envíe tráfico a una réplica que aún no escucha.

### Variables de entorno

| Variable | Para qué sirve |
|---|---|
| `JWT_SECRET` | Secreto para verificar los tokens; **igual al de ms-usuarios** |
| `APP_KEY` | Clave de la aplicación Laravel |
| `USUARIOS_SERVICE_URL`, `CATALOGO_SERVICE_URL`, `EXISTENCIAS_SERVICE_URL`, `ANALYTICS_SERVICE_URL`, `NOTIFICACIONES_SERVICE_URL` | Direcciones internas de los microservicios (por defecto, sus nombres de servicio y puertos) |

## Pruebas

El Gateway se prueba de extremo a extremo con las pruebas de rendimiento y los `curl` del [README principal](../README.md#probar-la-api-con-curl). Un ejemplo rápido de autorización:

```bash
# Sin token: 401. Con token de operador sobre una escritura de catálogo: 403.
curl -s -i http://localhost:8000/api/catalogo/productos | head -1
```

Los archivos `AGENTS.md` y `CLAUDE.md` de esta carpeta son guías para asistentes de IA generadas con el proyecto Laravel; no forman parte de la documentación del sistema.
