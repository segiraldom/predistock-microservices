# Frontend

Interfaz web de PrediStock. Consume **únicamente el API Gateway**; no se comunica directamente con ningún microservicio.

| | |
|---|---|
| **Tecnología** | React 19, Vite, React Router, Axios |
| **Servidor en contenedor** | Nginx (sirve el build estático) |
| **Puerto** | 5173 en Docker Compose, NodePort 30517 en Kubernetes |
| **Pruebas** | Vitest |

## Pantallas por rol

| Pantalla | Ruta | Quién entra |
|---|---|---|
| Inicio de sesión | `/login` | Todos |
| Analítica (segmentación, predicciones, sugerencias, entrenar) | `/analytics` | ADMIN, ANALISTA |
| Catálogo: productos, categorías, proveedores, unidades | `/catalogo/...` | Todos leen; solo ADMIN escribe |
| Existencias: stock, movimientos, traslados, órdenes de compra, devoluciones, lotes, bodegas, reportes | `/existencias/...` | Todos leen; ADMIN y OPERADOR_BODEGA registran (el operador, solo en su bodega) |
| Usuarios | `/usuarios` | ADMIN |

El cambio de contraseña está disponible una vez iniciada la sesión. La recuperación de contraseña (RF08) se expone solo por la API (ver [ms-usuarios](../ms-usuarios/README.md)), no tiene pantalla. La campana de alertas del encabezado muestra los productos por debajo del mínimo (RF09). Las rutas y los botones se ocultan según el rol del token (`src/hooks/usePermisos.js`); la autorización real la hace el Gateway.

## Cómo se ejecuta

**Con el sistema completo** (lo habitual): `docker compose up -d --build` desde la raíz y abrir <http://localhost:5173>. Ver el [README principal](../README.md).

**En modo desarrollo**, con el Gateway ya levantado en el puerto 8000:

```bash
cd frontend
npm install
npm run dev          # http://localhost:5173 con recarga en caliente
```

### URL del Gateway

La variable `VITE_GATEWAY_URL` (por defecto `http://localhost:8000/api`) se **fija al compilar**, no al arrancar. En Kubernetes hay que construir la imagen con la IP de Minikube; ver la sección de Kubernetes del [README principal](../README.md#despliegue-con-kubernetes-minikube).

## Pruebas y calidad

```bash
npm test             # Vitest, una sola ejecución
npm run lint         # Oxlint
npm run build        # genera dist/
```

## Estructura de `src/`

| Carpeta | Contenido |
|---|---|
| `api/` | Cliente Axios con el token y funciones por microservicio (`auth`, `catalogo`, `existencias`, `analitica`) |
| `pages/` | Una página por pantalla; `catalogo/` y `existencias/` agrupan las subsecciones |
| `components/` | Piezas compartidas: diseño general, campana de alertas, tablas |
| `context/` | Sesión del usuario |
| `hooks/` | Permisos por rol, consultas, filtros en la URL y paginación |
| `test/` | Utilidades de prueba |
