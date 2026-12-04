"""Instrumentation shared as source code. Each service has its own process and DB."""
import contextlib
import hmac
import json
import logging
import os
import queue
import threading
import time
import uuid
from collections import Counter

import httpx
from fastapi import HTTPException, Request
from opentelemetry import trace
from opentelemetry.exporter.otlp.proto.http.trace_exporter import OTLPSpanExporter
from opentelemetry.propagate import extract
from opentelemetry.sdk.resources import Resource
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import BatchSpanProcessor
from prometheus_client import Counter as MetricCounter, Histogram, Gauge, generate_latest, CONTENT_TYPE_LATEST
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool
from starlette.responses import Response

SERVICE = os.getenv('SERVICE_NAME', 'api')
INSTANCE = os.getenv('HOSTNAME', 'local')
pool = ConnectionPool(os.environ['DATABASE_URL'], min_size=1, max_size=8, open=False, kwargs={'row_factory': dict_row})
requests_total = MetricCounter('socrates_http_requests_total', 'HTTP requests', ['service', 'method', 'route', 'status'])
duration = Histogram('socrates_http_duration_seconds', 'HTTP latency', ['service', 'route'], buckets=(.01,.025,.05,.1,.25,.5,1,2.5,5,10))
errors_total = MetricCounter('socrates_errors_total', 'Unhandled errors', ['service'])
db_ready = Gauge('socrates_database_ready', 'Database readiness', ['service'])
business = MetricCounter('socrates_business_events_total', 'Commercial events', ['service', 'event'])
logs = queue.Queue(maxsize=2000)
logger = logging.getLogger('socrates')
logger.setLevel(logging.INFO)
logger.addHandler(logging.StreamHandler())
provider = TracerProvider(resource=Resource.create({'service.name':SERVICE,'service.instance.id':INSTANCE}))
provider.add_span_processor(BatchSpanProcessor(OTLPSpanExporter(endpoint=os.getenv('OTEL_EXPORTER_OTLP_TRACES_ENDPOINT','http://tempo:4318/v1/traces'))))
trace.set_tracer_provider(provider)
tracer = trace.get_tracer('socrates')

def event(name, **fields):
    span = trace.get_current_span().get_span_context()
    entry = {'timestamp':time.time(), 'level':'INFO', 'service':SERVICE, 'instance':INSTANCE,
             'event':name, 'trace_id':f'{span.trace_id:032x}' if span.is_valid else '', **fields}
    line=json.dumps(entry,ensure_ascii=False,default=str)
    logger.info(line)
    try: logs.put_nowait((str(time.time_ns()),line))
    except queue.Full: pass  # Telemetry must not stop the sales operation.

def ship_logs():
    with httpx.Client(timeout=3) as client:
        while True:
            ts,line=logs.get()
            try:
                client.post(os.getenv('LOKI_URL','http://loki:3100/loki/api/v1/push'),json={'streams':[{'stream':{'service':SERVICE,'instance':INSTANCE},'values':[[ts,line]]}]})
            except Exception: pass  # stdout remains the diagnostic source during outages.

@contextlib.asynccontextmanager
async def lifespan(app):
    pool.open(wait=True,timeout=30)
    threading.Thread(target=ship_logs,daemon=True).start()
    event('service_started')
    yield
    event('service_stopped')
    pool.close()
    provider.shutdown()

def admin(request:Request):
    expected=os.getenv('ADMIN_TOKEN','')
    if not expected or not hmac.compare_digest(request.headers.get('X-Admin-Token',''),expected):
        raise HTTPException(401,'Área do responsável: informe o token local.')

def install(app):
    @app.middleware('http')
    async def observe(request,call_next):
        start=time.perf_counter()
        request_id=request.headers.get('X-Request-ID','')
        if not request_id or len(request_id)>80: request_id=str(uuid.uuid4())
        with tracer.start_as_current_span(request.method+' '+request.url.path,context=extract(dict(request.headers))) as span:
            span.set_attribute('http.request.method',request.method)
            span.set_attribute('request.id',request_id)
            status=500
            try:
                response=await call_next(request)
                status=response.status_code
            except Exception:
                errors_total.labels(SERVICE).inc()
                event('unhandled_error',request_id=request_id)
                response=Response(json.dumps({'detail':'Falha interna. Consulte o identificador da requisição.'}),status_code=500,media_type='application/json')
            route=getattr(request.scope.get('route'),'path','unmatched')
            elapsed=time.perf_counter()-start
            span.set_attribute('http.route',route)
            span.set_attribute('http.response.status_code',status)
            span.set_attribute('service.instance.id',INSTANCE)
            if request.url.path not in ('/metrics','/health/live','/health/ready'):
                requests_total.labels(SERVICE,request.method,route,str(status)).inc()
                duration.labels(SERVICE,route).observe(elapsed)
                event('http_request',request_id=request_id,method=request.method,route=route,status=status,duration_ms=round(elapsed*1000,2))
            response.headers['X-Request-ID']=request_id
            response.headers['X-Instance-ID']=INSTANCE
            response.headers['X-Trace-ID']=f'{span.get_span_context().trace_id:032x}'
            return response

    @app.get('/health/live',include_in_schema=False)
    def live(): return {'service':SERVICE,'instance':INSTANCE,'live':True}

    @app.get('/health/ready',include_in_schema=False)
    def ready():
        try:
            with pool.connection(timeout=2) as conn: conn.execute('SELECT 1')
            db_ready.labels(SERVICE).set(1)
            return {'ready':True,'service':SERVICE}
        except Exception:
            db_ready.labels(SERVICE).set(0)
            raise HTTPException(503,'Banco indisponível')

    @app.get('/metrics',include_in_schema=False)
    def metrics():
        try:
            with pool.connection(timeout=2) as conn: conn.execute('SELECT 1')
            db_ready.labels(SERVICE).set(1)
        except Exception: db_ready.labels(SERVICE).set(0)
        return Response(generate_latest(),headers={'Content-Type':CONTENT_TYPE_LATEST})
