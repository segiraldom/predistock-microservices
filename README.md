# predistock-microservices

Sistema de gestión de inventarios basado en microservicios para **PrediStock**, una distribuidora de productos de consumo masivo con múltiples bodegas regionales. Incluye un microservicio de analítica que aplica minería de datos para segmentar productos por rotación y predecir la demanda por bodega.

Proyecto de Ingeniería de Software II, Universidad Nacional de Colombia, sede Manizales.
Integrantes: Sebastián Giraldo Montoya y Cristian Alfredo Bedoya Beltrán.

## Arquitectura

![Diagrama de arquitectura](diagrama_arquitectura.png)

Todo el tráfico entra por el **API Gateway** (puerto 8000), que valida el token JWT y reenvía la petición al microservicio correspondiente. Los microservicios y las bases de datos **no se publican** hacia el computador: solo son alcanzables desde la red interna de Docker o del clúster. Los puertos de la tabla son los de Docker Compose; los de Kubernetes están en [Despliegue con Kubernetes](#despliegue-con-kubernetes-minikube).

| Componente | Tecnología | Base de datos | Puerto | Documentación |
|---|---|---|---|---|
| API Gateway | Laravel (PHP) | — | **8000** (publicado) | [api-gateway](api-gateway/README.md) |
| Frontend | React / Vite | — | **5173** (publicado) | [frontend](frontend/README.md) |
| ms-usuarios | Express | PostgreSQL | 3000 (interno) | [ms-usuarios](ms-usuarios/README.md) |
| ms-catalogo | Django | PostgreSQL | 8001 (interno) | [ms-catalogo](ms-catalogo/README.md) |
| ms-existencias | Django | PostgreSQL | 8002 (interno) | [ms-existencias](ms-existencias/README.md) |
| ms-notificaciones | Express | — | 5001 (interno) | [ms-notificaciones](ms-notificaciones/README.md) |
| ms-analitica | Flask | PostgreSQL | 5000 (interno) | [ms-analitica](ms-analitica/README.md) |

Cada microservicio contiene en su carpeta `docs/` el modelo de datos (imagen y código de DBDiagram), el contrato OpenAPI (`*-openapi.yaml`) y las capturas del contrato (`Contratos_api/`).

## Cómo desplegar el proyecto

Hay dos formas, y cada una usa sus propios datos:

| Forma | Para qué | Qué levanta hoy |
|---|---|---|
| [Docker Compose](#despliegue-con-docker-compose) | Apoyo para el desarrollo local | El sistema completo |
| [Kubernetes](#despliegue-con-kubernetes-minikube) | Orquestación del proyecto | El sistema completo: gateway, frontend, los cinco microservicios y sus bases |

## Despliegue con Docker Compose

### Requisitos

- **Docker** con Docker Compose v2 (Docker Desktop en Windows y macOS, o Docker Engine en Linux).
- **Git**.
- Los puertos **8000** y **5173** libres.
- Unos 6 GB de memoria disponibles para Docker.

No hace falta instalar Node, Python ni PHP: todo corre dentro de contenedores.

### Pasos

**1. Clonar el repositorio**

```bash
git clone <url-del-repositorio>
cd predistock-microservices
```

**2. Crear el archivo `.env`** en la raíz del repositorio (no se sube a git porque contiene secretos). Copiar este contenido tal cual; son valores de desarrollo:

```env
JWT_SECRET=predistock_jwt_desarrollo_2026
POSTGRES_USER=predi_user
POSTGRES_PASSWORD=predi_password
AUTH_DB_NAME=autentificacion_db
ANALYTICS_DB_NAME=analitica_db
```

Sin este archivo, Docker Compose avisa de que las variables están vacías y el gateway y `ms-usuarios` no arrancan.

**3. Construir y levantar todo**

```bash
docker compose up -d --build
```

La primera vez descarga imágenes y construye, y puede tardar varios minutos. Además del sistema, el comando ejecuta tres servicios de un solo uso que cargan datos de demostración (usuarios, catálogo y existencias). El de existencias simula un año de movimientos y tarda **entre 2 y 4 minutos**.

**4. Esperar a que termine la carga de datos**

```bash
docker compose ps -a
```

El sistema está listo cuando los servicios `seed-usuarios`, `seed-catalogo` y `seed-existencias` aparecen como `Exited (0)` y los demás como `Up` (los que tienen verificación de salud, como `healthy`).

**5. Abrir el sistema**

- Interfaz web: <http://localhost:5173>
- API Gateway: <http://localhost:8000/api>

**6. Entrenar la analítica (una sola vez).** El entrenamiento no se dispara solo: se hace desde la pantalla de analítica del frontend o con la API (ver más abajo). Sin este paso, el panel de analítica queda vacío.

### Usuarios de demostración

| Rol | Correo | Contraseña | Qué puede hacer |
|---|---|---|---|
| Administrador | `admin@predistock.com` | `Admin2026*` | Todo |
| Operador de bodega | `operador@predistock.com` | `Operador2026*` | Consultar y registrar movimientos, traslados, devoluciones y recepciones **solo en su bodega** (bodega 1) |
| Analista | `analista@predistock.com` | `Analista2026*` | Consultar todo y usar la analítica |

### Probar la API con curl

```bash
# 1. Iniciar sesión y guardar el token
curl -s -X POST http://localhost:8000/api/usuarios/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@predistock.com","password":"Admin2026*"}'

# 2. Usar el token (reemplazar <TOKEN> por el valor del campo "token")
curl -s -H "Authorization: Bearer <TOKEN>" "http://localhost:8000/api/catalogo/productos?page_size=5"
curl -s -H "Authorization: Bearer <TOKEN>" "http://localhost:8000/api/existencias/stock?bodega_id=1"

# 3. Entrenar la analítica (roles ADMIN o ANALISTA)
curl -s -X POST -H "Authorization: Bearer <TOKEN>" -H "Content-Type: application/json" -d "{}" \
  http://localhost:8000/api/analytics/train
```

Rutas disponibles por el gateway: `/api/usuarios`, `/api/catalogo`, `/api/existencias`, `/api/notifications` y `/api/analytics`. El detalle de cada ruta está en el contrato OpenAPI de su microservicio.

### Datos de demostración

Al levantar el sistema se carga automáticamente:

- **Usuarios:** los tres de la tabla anterior.
- **Catálogo:** 3 unidades de medida, 7 categorías, 4 proveedores y 10 productos (`PRD-001` a `PRD-010`).
- **Existencias:** 3 bodegas (`SEED-B1`, `SEED-B2`, `SEED-B3`), 30 series producto-bodega con 12 meses de kardex (unas 2.400 operaciones), órdenes de compra, traslados, devoluciones, lotes con vencimiento y algunas series bajo el mínimo para provocar alertas.

La carga es idempotente: volver a ejecutar `docker compose up -d` no duplica datos.

### Detener, reiniciar y limpiar

```bash
docker compose down        # detiene todo y conserva los datos
docker compose up -d       # vuelve a levantarlo
docker compose down -v     # detiene todo y BORRA los datos (volúmenes); la próxima vez se vuelven a sembrar
```

### Problemas frecuentes

| Síntoma | Causa y solución |
|---|---|
| Avisos `The "JWT_SECRET" variable is not set` y el gateway no arranca | Falta el archivo `.env` (paso 2). |
| El puerto 8000 o 5173 ya está en uso | Cerrar el programa que lo usa o cambiar el puerto publicado en `docker-compose.yml`. |
| El panel de analítica sale vacío | Falta entrenar (paso 6). |
| Existencias aparece sin datos | La carga tarda unos minutos; revisar con `docker compose ps -a` y `docker compose logs seed-existencias`. |
| `ms-usuarios` falla con `Cannot find module` | Reconstruir ese servicio: `docker compose up -d --build ms-usuarios`. |
| Se quiere inspeccionar una base de datos | Las bases no se publican. Agregar temporalmente `ports` al servicio de la base en el compose (hay un comentario con el ejemplo). |

## Despliegue con Kubernetes (Minikube)

Despliega el sistema completo en un clúster local: frontend, API Gateway, los cinco microservicios y las tres bases de datos. Solo el frontend (puerto 30517) y el gateway (puerto 30080) se publican fuera del clúster; todo lo demás es interno.

### Requisitos

- **Minikube** y **kubectl** instalados, con Docker como controlador de Minikube.
- Unos 6 GB de memoria disponibles para Minikube.
- Los pasos se probaron en Linux.

### Manifiestos

Cada microservicio guarda sus manifiestos en su propia carpeta `k8s/`, junto a su código y su `Dockerfile`. En la raíz solo está lo común, el Namespace.

```
namespace.yaml            Namespace "predistock"
api-gateway/k8s/          configmap, secret, deployment, service, hpa
ms-usuarios/k8s/          configmap, secret, deployment, service, db (su PostgreSQL), seed-job
ms-catalogo/k8s/          configmap, secret, deployment, service
                          db-pvc, db-deployment, db-service (su PostgreSQL)
ms-existencias/k8s/       igual que catálogo
ms-notificaciones/k8s/    configmap, deployment, service
ms-analitica/k8s/         configmap, secret, deployment, service, db (su PostgreSQL)
frontend/k8s/             deployment, service
```

| Componente | Service | Réplicas |
|---|---|---|
| `api-gateway` | **NodePort 30080** | 3 (el HPA las ajusta entre 2 y 5 según la CPU) |
| `frontend` | **NodePort 30517** | 2 |
| `ms-usuarios` | ClusterIP 3000 | 2 |
| `ms-catalogo` | ClusterIP 8001 | 2 |
| `ms-existencias` | ClusterIP 8002 | 2 |
| `ms-notificaciones` | ClusterIP 5001 | 1 |
| `ms-analitica` | ClusterIP 5000 | 1 |
| `autentificacion-db`, `catalogo-db`, `existencias-db`, `analitica-db` | ClusterIP 5432 | 1 cada una |

Los Services se llaman igual que en `docker-compose.yml`, así las URLs entre microservicios no cambian. Cada base usa un PersistentVolumeClaim para conservar los datos si su Pod se reemplaza, y ms-analitica tiene además un volumen para sus modelos. La configuración va en ConfigMap y Secret de cada microservicio. Cada Deployment declara `readinessProbe` (no recibe tráfico hasta que responde) y `livenessProbe` (se reinicia si deja de responder): usan `/health` de cada servicio y, en el gateway, una comprobación de puerto.

### Pasos

Todos los comandos se ejecutan desde la raíz del repositorio. No se necesita el archivo `.env`: la configuración está en los ConfigMap y Secret.

**1. Iniciar Minikube y habilitar las métricas** (el HorizontalPodAutoscaler del gateway las necesita)

```bash
minikube start
minikube addons enable metrics-server
kubectl get nodes
```

**2. Construir las imágenes dentro de Minikube**

```bash
minikube image build -t api-gateway:1.0 ./api-gateway
minikube image build -t ms-usuarios:1.0 ./ms-usuarios
minikube image build -t ms-notificaciones:1.0 ./ms-notificaciones
minikube image build -t ms-catalogo:1.0 ./ms-catalogo
minikube image build -t ms-existencias:1.0 ./ms-existencias
minikube image build -t ms-analitica:1.0 ./ms-analitica
minikube image build -t frontend:1.0 \
  --build-opt=opt=build-arg:VITE_GATEWAY_URL=http://$(minikube ip):30080/api ./frontend
minikube image ls | grep 1.0
```

El frontend guarda la URL del gateway al compilarse; `30080` es el NodePort del gateway. Si cambia el puerto o la IP de Minikube, hay que reconstruir esta imagen. Con containerd como motor de Minikube, el argumento se escribe `opt=build-arg:NOMBRE=valor` (la forma `build-arg=...` falla). La construcción de ms-analitica tarda unos minutos.

**3. Aplicar los manifiestos**, primero el Namespace y luego cada microservicio:

```bash
kubectl apply -f namespace.yaml
kubectl apply -f ms-notificaciones/k8s/
kubectl apply -f ms-catalogo/k8s/
kubectl apply -f ms-existencias/k8s/
kubectl apply -f ms-usuarios/k8s/
kubectl apply -f ms-analitica/k8s/
kubectl apply -f api-gateway/k8s/
kubectl apply -f frontend/k8s/
kubectl get pods -n predistock
```

Es normal que catálogo y existencias se reinicien una o dos veces mientras su base arranca. Para actualizar un solo microservicio basta con aplicar su carpeta. Los usuarios de demostración los carga solos el Job `seed-usuarios` (queda en `Completed`).

**4. Cargar los datos de catálogo y existencias** (una sola vez, cuando los Pods estén en `Running`):

```bash
kubectl exec -n predistock deploy/ms-catalogo -- python manage.py seed_catalogo --confirmo
kubectl exec -n predistock deploy/ms-existencias -- python manage.py seed_existencias --confirmo --solo-si-vacio
```

**5. Abrir el sistema**

- Interfaz web: `http://$(minikube ip):30517` (o `minikube service frontend -n predistock --url`).
- API Gateway: `http://$(minikube ip):30080/api`.

Los usuarios de demostración y los ejemplos con `curl` son los de la sección de Docker Compose; solo cambia la dirección del gateway. Para entrenar la analítica (una sola vez):

```bash
TOKEN=$(curl -s -X POST http://$(minikube ip):30080/api/usuarios/auth/login -H "Content-Type: application/json" \
  -d '{"email":"admin@predistock.com","password":"Admin2026*"}' | python3 -c 'import sys,json;print(json.load(sys.stdin)["token"])')
curl -s -X POST -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d "{}" \
  http://$(minikube ip):30080/api/analytics/train
```

**6. Verificar**

```bash
kubectl get all -n predistock
kubectl get pvc -n predistock
kubectl get hpa -n predistock
kubectl exec -n predistock deploy/ms-existencias -- curl -s http://ms-catalogo:8001/api/catalogo/health
kubectl exec -n predistock deploy/ms-existencias -- curl -s http://ms-notificaciones:5001/api/notifications/health
kubectl logs -n predistock deploy/ms-notificaciones
```

### Escalado, recuperación y actualizaciones

```bash
kubectl delete pod -n predistock <nombre-del-pod>     # el Deployment crea otro
kubectl scale deployment ms-existencias -n predistock --replicas=3

# Publicar una versión nueva (la imagen debe existir en el nodo) y revertirla
minikube image build -t ms-notificaciones:1.1 ./ms-notificaciones
kubectl set image deployment/ms-notificaciones ms-notificaciones=ms-notificaciones:1.1 -n predistock
kubectl rollout status deployment/ms-notificaciones -n predistock
kubectl rollout history deployment/ms-notificaciones -n predistock
kubectl rollout undo deployment/ms-notificaciones -n predistock
```

### Detener y limpiar

```bash
minikube stop                           # detiene el clúster y conserva los datos
kubectl delete namespace predistock     # BORRA el despliegue, los volúmenes y sus datos
```

### Problemas frecuentes

| Síntoma | Causa y solución |
|---|---|
| Pod en `ErrImagePull` o `ImagePullBackOff` | La imagen no está en Minikube: repetir el paso 2 y comprobar con `minikube image ls`. |
| Pod que no arranca | Revisar los eventos con `kubectl describe pod -n predistock <nombre>` y la salida con `kubectl logs`. |
| `namespaces "predistock" not found` | Falta aplicar `namespace.yaml` (paso 3). |
| El frontend carga pero el inicio de sesión no responde | La imagen del frontend se compiló con otra dirección del gateway (por ejemplo, otra IP de Minikube). Repetir la construcción del frontend (paso 2) y reiniciarlo con `kubectl rollout restart deployment/frontend -n predistock`. |
| `kubectl get hpa` muestra `<unknown>` en la CPU | El HPA tarda un par de minutos en recibir métricas; si persiste, comprobar que se habilitó `metrics-server` (paso 1). |

## Pruebas

### Pruebas automáticas de cada microservicio

```bash
kubectl exec -n predistock deploy/ms-catalogo -- python manage.py test catalogo        # 122 pruebas (Kubernetes)
kubectl exec -n predistock deploy/ms-existencias -- python manage.py test inventario   # 98 pruebas (Kubernetes)
docker compose exec ms-catalogo python manage.py test catalogo        # 122 pruebas (Docker Compose)
docker compose exec ms-existencias python manage.py test inventario   # 98 pruebas (Docker Compose)
cd ms-notificaciones && npm install && npm test                       # 35 pruebas (jest)
cd ms-usuarios && npm install && npm test                            # 4 pruebas (jest)
docker compose exec ms-analitica python -m pytest tests               # pytest
cd frontend && npm install && npm test                                # vitest
```

### Pruebas de rendimiento (Locust)

El archivo [`performance-tests/locustfile.py`](performance-tests/locustfile.py) contiene las 15 pruebas de cada integrante, en dos clases separadas: `Pruebas_Cristian` (ms-usuarios, ms-analitica y API Gateway) y `Pruebas_Sebastian` (ms-catalogo y ms-existencias). Todas pasan por el gateway. Las pruebas de escritura de `Pruebas_Sebastian` usan la bodega `PERF-B1` y productos con prefijo `PERF-`, para no tocar los datos de demostración.

**Con interfaz web.** Locust corre en su propio contenedor, que solo arranca bajo demanda (perfil `testing`):

```bash
docker compose --profile testing up -d locust
```

Abrir <http://localhost:8089>, elegir la clase a ejecutar, el número de usuarios y la rampa. Para detener solo Locust: `docker compose stop locust`.

**Sin interfaz** (ejemplo: 100 usuarios, rampa de 50 por segundo, 2 minutos, con informe HTML):

```bash
docker compose --profile testing run --rm locust locust -f locustfile.py --headless \
  -u 100 -r 50 -t 2m -H http://api-gateway:8000 \
  --html resultados-entrega3/informe.html Pruebas_Sebastian
```

**Contra Kubernetes.** Con el sistema desplegado en Minikube, Locust corre en su contenedor con la red del computador y apunta al NodePort del gateway (ejemplo: 100 usuarios, rampa de 50, 60 segundos):

```bash
docker build -t predistock-locust:local performance-tests
docker run --rm --network host -v "$PWD/performance-tests":/locust -w /locust predistock-locust:local \
  locust -f locustfile.py --headless -u 100 -r 50 -t 60s -H http://$(minikube ip):30080 \
  --html resultados-entrega4/informe.html Pruebas_Sebastian
```

### Línea base: resultados de la Entrega 3

Informes completos en [`performance-tests/resultados-entrega3/`](performance-tests/resultados-entrega3/). Todas las corridas se hicieron en un solo computador, con el sistema y Locust en la misma máquina, así que los tiempos absolutos son orientativos.

**Pruebas de catálogo y existencias (Sebastián)** — 2 minutos por corrida:

| Carga | Peticiones | Fallos | Mediana | p95 | Peticiones/s |
|---|---|---|---|---|---|
| 20 usuarios, rampa 5 | 1.362 | 0 | 160 ms | 680 ms | 11,4 |
| 100 usuarios, rampa 50 | 1.567 | 0 | 5,1 s | 6,8 s | 13,1 |
| 200 usuarios, rampa 30 | 1.233 | 0 | 10 s | 26 s | 10,3 |

**Pruebas de usuarios, analítica y gateway (Cristian):**

| Carga | Peticiones | Fallos | Mediana | p95 | Peticiones/s |
|---|---|---|---|---|---|
| 20 usuarios, rampa 5 | 266 | 1 | 43 ms | 29 s* | 5,5 |
| 100 usuarios, rampa 50 | 414 | 1 | 6,4 s | 30 s | 8,6 |
| 200 usuarios, rampa 30 | 463 | 1 | 8,0 s | 38 s | 8,4 |

\* En la corrida de 20 usuarios la mediana es de 43 ms; el p95 lo elevan unas pocas peticiones de unos 30 s de las primeras rutas de analítica y gateway (arranque en frío).

**Lectura de los resultados**

- Con **20 usuarios** el sistema cumple RNF06 (consultas por debajo de 2 s) en catálogo y existencias.
- Con **100 y 200 usuarios** no se cumple: el sistema se estanca en unas **10 a 13 peticiones por segundo sin importar cuántos usuarios haya**, y el tiempo de respuesta crece de forma proporcional a los usuarios.
- Todos los endpoints, de catálogo, de existencias y de escritura, tardan casi lo mismo bajo carga (6 a 7 s de mediana con 100 usuarios). Eso apunta a un punto común por el que pasan todas las peticiones, el **API Gateway**, que se ejecuta con el servidor de desarrollo de PHP (`php artisan serve`), el cual atiende una petición a la vez. Los microservicios de Django (gunicorn con 3 procesos) y las bases de datos quedan prácticamente ociosas.
- El inicio de sesión también es lento con muchos usuarios simultáneos (el hash de contraseñas consume CPU).
- Estos resultados son la **línea base "antes"** para las optimizaciones de la Entrega 4 (más procesos en el gateway, servidor de producción y revisión del login), que se compararán "antes y después".

### Resultados finales (Entrega 4)

Informes completos en [`performance-tests/resultados-entrega4/`](performance-tests/resultados-entrega4/). Las corridas se hicieron contra el sistema desplegado en Kubernetes (Minikube, un solo nodo), a través del NodePort del gateway, con Locust en el mismo computador. Cada corrida dura 60 segundos.

**Pruebas de catálogo y existencias (Sebastián):**

| Carga | Peticiones | Fallos | Mediana | p95 | Peticiones/s |
|---|---|---|---|---|---|
| 20 usuarios, rampa 5 | 754 | 0 | 74 ms | 160 ms | 12,7 |
| 100 usuarios, rampa 50 | 1.663 | 0 | 1,6 s | 3,6 s | 28,1 |
| 200 usuarios, rampa 30 | 2.126 | 0 | 1,8 s | 11 s | 35,9 |
| 500 usuarios, rampa 50 | 431 | 0 | 26 s | 48 s | 7,3 |

**Comparación antes y después (Sebastián)**

| Carga | Mediana | p95 | Peticiones/s |
|---|---|---|---|
| 20 usuarios | 160 ms → **74 ms** | 680 ms → **160 ms** | 11,4 → 12,7 |
| 100 usuarios | 5,1 s → **1,6 s** | 6,8 s → **3,6 s** | 13,1 → **28,1** |
| 200 usuarios | 10 s → **1,8 s** | 26 s → **11 s** | 10,3 → **35,9** |

"Antes" es la Entrega 3 (Docker Compose, gateway con un solo proceso, corridas de 2 minutos); "después" es la Entrega 4 (Kubernetes, corridas de 60 segundos). Las optimizaciones aplicadas entre ambas:

- El gateway atiende con 4 procesos (`PHP_CLI_SERVER_WORKERS=4`) en lugar de uno.
- El gateway tiene varias réplicas y un HorizontalPodAutoscaler (de 2 a 5 réplicas según la CPU).
- ms-catalogo y ms-existencias corren con 2 réplicas cada uno, detrás de su Service.

La comparación mide el efecto conjunto de estos cambios, no el de cada uno por separado.

**Lectura de los resultados**

- Se eliminó el estancamiento de la Entrega 3: el sistema ya no se queda en 10 a 13 peticiones por segundo, sino que llega a unas 28 con 100 usuarios y 36 con 200.
- **RNF06 (consultas por debajo de 2 s)** se cumple en la mediana con 20, 100 y 200 usuarios. Con 200 usuarios cada endpoint de catálogo y existencias responde entre 1,4 y 2 s de mediana; el p95 de 11 s lo eleva sobre todo el inicio de sesión.
- El **inicio de sesión** es ahora el punto más lento (mediana de 7,1 s con 100 usuarios y de 11 s con 200), por el costo de calcular el hash de las contraseñas. Es el siguiente punto a optimizar.
- Con **500 usuarios** el sistema se satura (mediana de 26 s, sin errores): todos los componentes y Locust comparten un solo computador.
- **Hallazgo sobre el escalado automático:** en una primera corrida de 100 usuarios el HPA subió el gateway de 2 a 4 réplicas durante la prueba y 13 inicios de sesión recibieron `Connection refused`. La causa más probable es que el Service envió tráfico a los Pods nuevos antes de que el gateway estuviera escuchando, porque no tenía una verificación de preparación (`readinessProbe`). Después de las mediciones se agregó un `readinessProbe` y un `livenessProbe` a todos los Deployments; esa corrección **aún no se ha vuelto a medir**. Esa corrida se repitió; la tabla muestra la repetición, en la que el HPA no alcanzó a escalar y no hubo fallos.


**Pruebas de usuarios, analítica y gateway (Cristian):**

| Carga | Peticiones | Fallos | Promedio | Máximo | Peticiones/s | Duración |
|---|---|---|---|---|---|---|
| 20 usuarios, rampa 5 | 787 | 0 | 85,03 ms | 923 ms | 13,11 | 60 s |
| 100 usuarios, rampa 50 | 580 | 0 | 3,10 s | 11,31 s | 23,91 | 24 s |
| 200 usuarios, rampa 30 | 160 | 2 | 6,28 s | 36,42 s | 3,58 | 45 s |
| 500 usuarios, rampa 50 | 480 | 4 | 16,76 s | 54,82 s | 7,99 | 60 s |

### Comparación antes y después (Cristian)

| Carga | Promedio | Máximo | Peticiones/s | Fallos |
|---|---|---|---|---|
| 20 usuarios (rampa 5) | 2,31 s → **85,03 ms** | 30,02 s → **923 ms** | 5,49 → **13,11** | 1 → **0** |
| 100 usuarios (rampa 50) | 10,83 s → **3,10 s** | 32,15 s → **11,31 s** | 8,65 → **23,91** | 1 → **0** |
| 200 usuarios (rampa 30) | 15,33 s → **6,28 s** | 47,61 s → **36,42 s** | 8,44 → **3,58** | 1 → **2** |
| 500 usuarios (rampa 50) | — → **16,76 s** | — → **54,82 s** | — → **7,99** | — → **4** |

"Antes" corresponde a la Entrega 3 (Docker Compose, gateway con un solo proceso y ~1 minuto por corrida); "después" corresponde a la Entrega 4 (Kubernetes en Minikube, corridas de hasta 60 segundos con prueba adicional de estrés a 500 usuarios). Las optimizaciones aplicadas sobre los servicios evaluados (`api-gateway`, `ms-usuarios` y `ms-analitica`):

- El `api-gateway` opera con 4 trabajadores (`PHP_CLI_SERVER_WORKERS=4`) y 2 réplicas detrás de un Service con `HorizontalPodAutoscaler` (2 a 5 réplicas).
- `ms-usuarios` corre con 2 réplicas detrás de su `ClusterIP`, repartiendo la carga de validación de tokens y autenticación.
- `ms-analitica` se desplegó con almacenamiento persistente dedicado (`analitica-db-pvc` y `analitica-models-pvc`) y comunicación interna directa hacia el Gateway para consultar existencias.

**Lectura de los resultados**

- **Estabilidad de `ms-analitica` bajo carga normal y media:** En la Entrega 3 el microservicio de Analítica presentaba fallos incluso con pocos usuarios: con 20 usuarios (rampa 5) falló `/segmentation` (Bodega 1), con 100 usuarios falló `/predictions` (Bodegas 2-3) y con 200 usuarios falló `/suggestions` por *timeouts* cercanos a los 30 s. En la Entrega 4, tras migrar a Kubernetes, `ms-analitica` completó **0 fallos** tanto en 20 como en 100 usuarios, reduciendo su latencia promedio de ~2,6–3,9 s a **64–72 ms** en 20 usuarios y a **1,45–1,88 s** en 100 usuarios (cumpliendo RNF06).
- **Mejora de latencia y rendimiento en 20 y 100 usuarios:** Con 20 usuarios la latencia promedio bajó un **96 %** (de 2,31 s a 85,03 ms) y el rendimiento subió de 5,49 a 13,11 peticiones/s. Con 100 usuarios el promedio bajó de 10,83 s a **3,10 s** y el *rendimiento* casi se triplicó (de 8,65 a **23,91 peticiones/s**).
- **Reducción de métodos ejecutados y punto de ruptura desde 200 usuarios (ramp 30) y 500 usuarios (ramp 50):** En las pruebas de estrés de 200 usuarios (45 s) y 500 usuarios (60 s) el sistema vuelve a saturarse en un solo nodo local de Minikube, apareciendo 2 y 4 fallos respectivamente en `ms-analitica` (`/predictions`, `/segmentation` y `/suggestions`). Se observa además que, a mayor concurrencia y tasa de subida (*ramp-up*), se ejecutan menos métodos del flujo: cada usuario virtual en Locust debe completar primero `on_start()` (dos `POST /auth/login` para Admin y Operador) antes de pasar a las demás pruebas, y al ser usuarios bloqueantes que esperan respuesta antes de lanzar la siguiente petición, la cola en el cálculo criptográfico de contraseñas retiene a los hilos (en 500 usuarios, 463 de las 480 peticiones completadas correspondieron al login inicial). Cabe señalar que, aunque se configuró una duración de 60 s en las opciones avanzadas de Locust para todas las corridas, los reportes registraron intervalos efectivos menores bajo alta carga: 24 s en la prueba de 100 usuarios y 45 s en la de 200 usuarios.

## Documentación del proyecto

### Entregable 1 y 2
Documento del proyecto: [Word](https://docs.google.com/document/d/1pFcNoO7ipG6wNtiSa-vUY8vs0gyYko1cDF7qsKA8QlI/edit?usp=sharing)

Bitácora con el historial de uso de inteligencia artificial sobre el proyecto: [Excel](https://docs.google.com/spreadsheets/d/1wuUlhUjcsTYM6YiBSMaE9YGNzpfD2nWwGhTXV3rdr9c/edit?usp=sharing)

## Estado y alcance

### Entrega 3

- Microservicios implementados y accesibles únicamente a través del API Gateway.
- Comunicación entre microservicios por REST: existencias consulta a catálogo y avisa a notificaciones, y analítica lee el histórico y el stock de existencias a través del gateway.
- Un Dockerfile por microservicio y orquestación local con Docker Compose.
- Datos de demostración cargados automáticamente.
- 15 pruebas de rendimiento por integrante con resultados preliminares.

### Entrega 4

- Sistema completo desplegado en Kubernetes: un Deployment y un Service por componente, ConfigMap y Secret por microservicio, volúmenes persistentes para las bases y escalado con réplicas y un HorizontalPodAutoscaler en el gateway. Ver [Despliegue con Kubernetes](#despliegue-con-kubernetes-minikube).
- Todas las peticiones externas pasan por el API Gateway; solo el gateway y el frontend se publican fuera del clúster.
- Resultados finales de las pruebas de rendimiento y comparación antes/después: ver [Resultados finales (Entrega 4)](#resultados-finales-entrega-4).
