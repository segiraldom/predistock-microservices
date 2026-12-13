# ms-analitica

Microservicio encargado del pipeline de minería de datos de PrediStock: toma el histórico de movimientos del microservicio de existencias, lo limpia y normaliza, segmenta los productos por rotación con K-Means, predice la demanda por bodega con Random Forest y genera sugerencias de distribución de stock e indicadores para el dashboard.

| | |
|---|---|
| **Tecnología** | Python / Flask (pandas, scikit-learn) |
| **Base de datos** | PostgreSQL (`analitica_db`) |
| **Almacenamiento de modelos** | Volumen persistente (PVC) montado en `/app/models` |
| **Puerto local** | 5000 |
| **Ruta vía Gateway** | `/api/analytics` |
| **Requerimientos** | RFM_01 a RFM_07, RF14, RNFM_01, RNFM_02, RNFM_03 |
| **Depende de** | ms-existencias (consulta del histórico de movimientos y stock) |

## Modelo de datos

Para la representación del modelo de datos se utilizó DBDiagram. El código fuente del diagrama está en [`docs/db-diagram.txt`](docs/db-diagram.txt) para futuras modificaciones.

![Modelo de datos analítica](docs/modelo-datos-analitica.png)

| Tabla | Qué representa |
|---|---|
| `trained_models` | Cada modelo entrenado (K-Means o Random Forest), su versión, la ruta del archivo en el volumen persistente y sus métricas |
| `inventory_segmentation` | Grupo de rotación asignado por K-Means a cada producto en cada bodega (RFM_05) |
| `demand_predictions` | Demanda futura estimada por Random Forest por producto, bodega y periodo (RFM_06) |
| `stock_suggestions` | Cantidad óptima de stock sugerida por producto y bodega (RFM_07) |

**Decisiones principales**
- **Los modelos no se guardan en la base de datos**, solo su ruta. Los archivos `.pkl` o `.joblib` viven en el volumen persistente, para no reentrenar en cada reinicio del contenedor (RNFM_02).
- **Cada resultado referencia al modelo que lo generó** (`model_id`), lo que permite saber con qué versión se calculó cada segmentación, predicción o sugerencia.
- **`product_id` y `warehouse_id` son referencias lógicas** a los microservicios de catálogo y existencias: no tienen llave foránea física (RNF02). Los datos se obtienen por API, nunca accediendo a la base de otro servicio.
- **Control de calidad (RNFM_03):** un modelo de Random Forest solo reemplaza al vigente si alcanza R² > 0.70.

## Contrato de API

Contrato OpenAPI: [`docs/analitica-openapi.yaml`](docs/analitica-openapi.yaml). Para visualizarlo, copiar su contenido en [Swagger Editor](https://editor.swagger.io/).

![Métodos](docs/Contratos_api/metodos.png)

Capturas por endpoint en [`docs/Contratos_api/`](docs/Contratos_api/): pipeline (`metodo_run`), segmentación (`metodo_segmentation`), predicciones (`metodo_predictions`) e indicadores (`metodo_indicators`).

## Endpoints

Rutas vía Gateway (prefijo `/api/analytics`), permitidas a los roles ADMIN y ANALISTA. El contrato OpenAPI (versión 1.1.0) describe exactamente estas rutas:

| Ruta | Método | Descripción |
|---|---|---|
| `/train` | POST | Ejecuta el pipeline completo: extracción del histórico desde existencias, limpieza, K-Means, Random Forest y cálculo de sugerencias. Responde `201` con las métricas; `400` si no hay movimientos, `422` si los datos no alcanzan para entrenar y `503` si existencias no responde |
| `/segmentation` | GET | Grupo de rotación por producto y bodega (opcional `warehouse_id`) |
| `/predictions` | GET | Demanda futura estimada por producto y bodega (opcional `warehouse_id`) |
| `/suggestions` | GET | Stock óptimo sugerido por producto y bodega (opcional `warehouse_id`) |
| `/health` | GET | Estado del servicio (solo red interna, ruta `/health` sin prefijo) |

Respecto al diseño de la Entrega 2, `POST /pipeline/run` pasó a ser `POST /train`, se agregó `GET /suggestions` y `GET /dashboard/indicators` no se implementó: el frontend arma el panel con `segmentation`, `predictions` y `suggestions`. Las capturas de `docs/Contratos_api/` corresponden a la versión anterior del contrato.

### Cómo probarlo

El entrenamiento no se dispara solo; pueden ejecutarlo los roles ADMIN y ANALISTA. Hay que haber sembrado antes existencias (ver [README principal](../README.md)):

```bash
TOKEN=$(curl -s -X POST http://localhost:8000/api/usuarios/auth/login -H "Content-Type: application/json" \
  -d '{"email":"admin@predistock.com","password":"Admin2026*"}' | python3 -c 'import sys,json;print(json.load(sys.stdin)["token"])')
curl -s -X POST -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d "{}" http://localhost:8000/api/analytics/train
curl -s -H "Authorization: Bearer $TOKEN" "http://localhost:8000/api/analytics/segmentation?warehouse_id=1"
```

También se puede entrenar desde la pantalla **Analítica** del frontend. El entrenamiento puede tardar de decenas de segundos a unos minutos.

## Cómo funciona el pipeline

| Módulo (`app/pipeline/`) | Función |
|---|---|
| `collector.py` | Obtiene movimientos y stock de ms-existencias **a través del API Gateway** (nunca de su base de datos) |
| `preprocessor.py` | Limpieza y normalización de los datos |
| `clustering.py` | Segmentación por rotación con K-Means |
| `demand_predictor.py` | Predicción de demanda por bodega con Random Forest; el modelo nuevo solo reemplaza al vigente si R² > 0.70 |
| `inventory_rules.py` | Calcula las sugerencias de stock a partir de las predicciones |

## Cómo se ejecuta

```bash
docker compose up -d --build analitica-db ms-analitica
docker compose ps
docker compose logs -f ms-analitica
```

El puerto 5000 no se publica: se usa por el Gateway. Como el recolector llama al Gateway, el Gateway y existencias deben estar levantados. En Kubernetes, los manifiestos están en [`k8s/`](k8s/) (con un PVC `analitica-models-pvc` para los modelos); esta imagen tarda unos minutos en construirse por scikit-learn y pandas.

### Variables de entorno

| Variable | Para qué sirve |
|---|---|
| `DATABASE_URL` | Conexión a `analitica_db` |
| `EXISTENCIAS_SERVICE_URL` | Base desde la que se leen los datos (`http://api-gateway:8000/api`) |
| `MODELS_STORAGE_PATH` | Carpeta de los modelos entrenados (`/app/models`, volumen persistente) |
| `PORT` | Puerto de Flask (5000) |
| `FLASK_ENV` | Con `development` activa el modo de depuración |
| `JWT_SECRET` | Firma el token de servicio con el que el recolector consulta el Gateway; igual al del Gateway |

## Pruebas

Pruebas con pytest en [`tests/`](tests/) (`test_analytics.py` y `test_collector.py`), que no necesitan los otros servicios:

```bash
docker compose exec ms-analitica python -m pytest tests
```
