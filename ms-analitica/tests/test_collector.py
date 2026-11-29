"""Lectura de datos de ms-existencias: sin red, con las respuestas simuladas."""
import pytest
import requests

from app.pipeline import collector
from app.pipeline.collector import DataCollector, DataSourceUnavailable


class Respuesta:
    def __init__(self, datos, estado=200):
        self.datos = datos
        self.estado = estado

    def json(self):
        return self.datos

    def raise_for_status(self):
        if self.estado >= 400:
            raise requests.HTTPError(f"HTTP {self.estado}")


def registro(producto_id, cantidad):
    return {"producto_id": producto_id, "bodega_id": 1, "cantidad": cantidad}


def test_stock_recorre_todas_las_paginas(monkeypatch):
    paginas = {1: [registro(i, 5) for i in range(1, 101)], 2: [registro(101, 2.5)]}
    monkeypatch.setattr(collector.requests, "get",
                        lambda url, params=None, **_: Respuesta(paginas[params["page"]]))

    stock = DataCollector().get_current_stock_map()

    assert len(stock) == 101
    assert stock[(101, 1)] == 2.5


@pytest.mark.parametrize("metodo", ["get_current_stock_map", "get_historical_movements"])
def test_un_fallo_no_se_reemplaza_por_datos_de_ejemplo(monkeypatch, metodo):
    monkeypatch.setattr(collector.requests, "get", lambda *a, **k: Respuesta({}, estado=503))

    with pytest.raises(DataSourceUnavailable):
        getattr(DataCollector(), metodo)()
