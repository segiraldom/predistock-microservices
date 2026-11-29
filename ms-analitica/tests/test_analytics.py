import pytest
from app import create_app
from app.database import Base, engine
from app.pipeline.collector import DataCollector, DataSourceUnavailable
from app.pipeline.seeder import generate_mock_historical_data

@pytest.fixture
def client():
    app = create_app()
    app.config['TESTING'] = True
    with app.test_client() as client:
        with app.app_context():
            Base.metadata.create_all(bind=engine)
        yield client

@pytest.fixture
def datos_de_prueba(monkeypatch):
    """El pipeline se prueba con datos sintéticos, sin depender de ms-existencias."""
    monkeypatch.setattr(DataCollector, 'get_historical_movements', lambda self: generate_mock_historical_data())
    monkeypatch.setattr(DataCollector, 'get_current_stock_map', lambda self: {(1, 1): 1000.0})

def test_sin_stock_real_no_se_entrena(client, datos_de_prueba, monkeypatch):
    def fallar(self):
        raise DataSourceUnavailable('No fue posible consultar ms-existencias')
    monkeypatch.setattr(DataCollector, 'get_current_stock_map', fallar)

    response = client.post('/api/analytics/train')

    assert response.status_code == 503
    assert 'ms-existencias' in response.get_json()['message']

def test_health_check(client):
    """Verifica que el servicio esté arriba."""
    response = client.get('/health')
    assert response.status_code == 200
    assert response.get_json()['status'] == 'UP'

def test_pipeline_execution(client, datos_de_prueba):
    """Prueba el ciclo de minería: K-Means, Random Forest y Reglas de Stock."""
    response = client.post('/api/analytics/train')
    assert response.status_code == 201
    
    data = response.get_json()
    assert data['status'] == 'success'
    assert 'metrics' in data
    assert 'kmeans' in data['metrics']
    assert 'random_forest' in data['metrics']
    # Comprobar cumplimiento de RNFM_03
    assert data['metrics']['random_forest']['r2_score'] >= 0.70

def test_get_segmentation_endpoint(client):
    """Verifica lectura de clusters."""
    response = client.get('/api/analytics/segmentation')
    assert response.status_code == 200
    assert isinstance(response.get_json(), list)

def test_get_predictions_endpoint(client):
    """Verifica consulta de predicciones de demanda."""
    response = client.get('/api/analytics/predictions')
    assert response.status_code == 200
    assert isinstance(response.get_json(), list)