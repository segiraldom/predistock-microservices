import os
import time
import json
import hmac
import hashlib
import base64
import requests
import pandas as pd
from app.config import Config

TAMANO_PAGINA = 100  # máximo que admite ms-existencias
ESPERA_SEGUNDOS = 15


class DataSourceUnavailable(Exception):
    """No se pudieron leer los datos de ms-existencias. No se reemplazan por datos de ejemplo."""


def _generate_service_jwt() -> str:
    """Genera un JWT efímero (60s) firmado con JWT_SECRET para consultar el API Gateway."""
    secret = os.environ.get("JWT_SECRET", "")
    if not secret:
        return ""

    def b64url(data: bytes) -> str:
        return base64.urlsafe_b64encode(data).rstrip(b"=").decode("utf-8")

    now = int(time.time())
    header = b64url(json.dumps({"alg": "HS256", "typ": "JWT"}).encode("utf-8"))
    payload = b64url(json.dumps({
        "sub": 0,
        "rol": "ANALISTA",
        "bodega_id": None,
        "iat": now,
        "exp": now + 60
    }).encode("utf-8"))

    signature = b64url(
        hmac.new(secret.encode("utf-8"), f"{header}.{payload}".encode("utf-8"), hashlib.sha256).digest()
    )
    return f"{header}.{payload}.{signature}"


class DataCollector:
    def __init__(self):
        base = Config.EXISTENCIAS_SERVICE_URL.rstrip("/")
        self.history_endpoint = f"{base}/existencias/movimientos/historico"
        self.stock_endpoint = f"{base}/existencias/stock"

    def _auth_headers(self) -> dict:
        token = _generate_service_jwt()
        return {"Authorization": f"Bearer {token}"} if token else {}

    def _get(self, url: str, params: dict = None) -> list:
        """Devuelve los registros de una consulta a existencias vía Gateway."""
        try:
            response = requests.get(url, params=params, headers=self._auth_headers(), timeout=ESPERA_SEGUNDOS)
            response.raise_for_status()
            payload = response.json()
        except (requests.RequestException, ValueError) as error:
            raise DataSourceUnavailable(f"No fue posible consultar ms-existencias: {error}") from error
        return payload if isinstance(payload, list) else payload.get("data", payload.get("results", []))

    def get_historical_movements(self) -> pd.DataFrame:
        """Extrae el historial consolidado de movimientos desde ms-existencias vía Gateway."""
        return pd.DataFrame(self._get(self.history_endpoint))

    def get_current_stock_map(self) -> dict:
        """
        Recorre todas las páginas de GET /api/existencias/stock y construye:
        {(producto_id, bodega_id): cantidad_actual}
        """
        stock_map = {}
        page = 1
        while True:
            records = self._get(self.stock_endpoint, {"page": page, "page_size": TAMANO_PAGINA})
            for item in records:
                stock_map[(int(item["producto_id"]), int(item["bodega_id"]))] = float(item["cantidad"])
            if len(records) < TAMANO_PAGINA:
                return stock_map
            page += 1
